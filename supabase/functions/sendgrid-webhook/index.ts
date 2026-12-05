import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface SendGridEvent {
  sg_event_id?: string;
  sg_message_id: string;
  event: string;
  email: string;
  timestamp: number;
  campaign_id?: string;
  template_db_id?: string;
  user_id?: string;
  url?: string;
  useragent?: string;
  ip?: string;
  reason?: string;
  tls?: boolean;
  scope?: string;
  [key: string]: unknown;
}

const VALID_EVENTS = new Set([
  "processed", "delivered", "open", "click", "bounce",
  "dropped", "spamreport", "unsubscribe", "deferred"
]);

async function processEvents(events: SendGridEvent[]): Promise<{ processed: number; errors: number }> {
  let processed = 0;
  let errors = 0;

  for (const event of events) {
    try {
      if (!VALID_EVENTS.has(event.event)) {
        errors++;
        continue;
      }

      const timestamp = new Date(event.timestamp * 1000).toISOString();

      const userId = event.user_id || null;
      const campaignId = event.campaign_id || null;
      const templateId = event.template_db_id || null;

      // Insert the event record
      const { error: insertError } = await supabase.from("email_events").insert({
        sg_event_id: event.sg_event_id || "",
        sg_message_id: event.sg_message_id,
        event_type: event.event,
        email: event.email,
        timestamp,
        campaign_id: campaignId,
        template_id: templateId,
        user_id: userId,
        url: event.url || "",
        user_agent: event.useragent || "",
        ip: event.ip || "",
        reason: event.reason || "",
        tls: event.tls ?? true,
        scope: event.scope || "",
        raw_event: event,
      });

      if (insertError) {
        console.error("Insert error:", insertError);
        errors++;
        continue;
      }

      // Update email_sends status for terminal events
      if (["delivered", "bounce", "dropped"].includes(event.event)) {
        const statusMap: Record<string, string> = {
          delivered: "sent",
          bounce: "bounced",
          dropped: "failed",
        };
        await supabase
          .from("email_sends")
          .update({ status: statusMap[event.event] || "sent" })
          .eq("sg_message_id", event.sg_message_id);
      }

      // Handle suppression events
      if (["unsubscribe", "spamreport", "bounce"].includes(event.event)) {
        const reasonMap: Record<string, string> = {
          unsubscribe: "unsubscribe",
          spamreport: "spam_report",
          bounce: "bounce",
        };
        if (userId) {
          await supabase.from("email_suppressions").upsert(
            { user_id: userId, email: event.email, reason: reasonMap[event.event] || "manual" },
            { onConflict: "user_id,email,reason" }
          );
        }
      }

      // Update campaign metrics
      if (campaignId) {
        await updateCampaignAggregate(campaignId);
      }

      // Update template metrics
      if (templateId) {
        await updateTemplateMetrics(templateId);
      }

      // Update A/B test metrics
      const customArgs = (event as Record<string, unknown>)._a_b_test_id || (event as Record<string, unknown>).ab_test_id;
      if (customArgs) {
        const abTestId = String(customArgs);
        const variant = String((event as Record<string, unknown>).ab_variant || "a").toLowerCase() as "a" | "b";
        const eventTypeMap: Record<string, string> = {
          open: "open",
          click: "click",
          unsubscribe: "unsubscribe",
        };
        const mapped = eventTypeMap[event.event];
        if (mapped) {
          await supabase.rpc("increment_ab_test_metric", {
            test_id: abTestId,
            variant,
            metric_type: mapped,
          }).catch(() => {
            // RPC may not exist yet; skip gracefully
          });
        }
      }

      processed++;
    } catch (err) {
      console.error("Event processing error:", err);
      errors++;
    }
  }

  return { processed, errors };
}

async function updateCampaignAggregate(campaignId: string): Promise<void> {
  const { data: events } = await supabase
    .from("email_events")
    .select("event_type, email")
    .eq("campaign_id", campaignId);

  if (!events || events.length === 0) return;

  const counts: Record<string, number> = {};
  const uniqueOpens = new Set<string>();
  const uniqueClicks = new Set<string>();

  events.forEach(e => {
    counts[e.event_type] = (counts[e.event_type] || 0) + 1;
    if (e.event_type === "open") uniqueOpens.add(e.email);
    if (e.event_type === "click") uniqueClicks.add(e.email);
  });

  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id;

  const { count: sentCount } = await supabase
    .from("email_sends")
    .select("*", { count: "exact", head: true })
    .eq("campaign_id", campaignId)
    .eq("status", "sent");

  const sent = sentCount || 0;
  const opened = uniqueOpens.size;
  const replied = counts["click"] || 0;

  await supabase
    .from("campaigns")
    .update({
      sent,
      opened,
      replied,
      open_rate: sent > 0 ? Number(((opened / sent) * 100).toFixed(1)) : 0,
      reply_rate: sent > 0 ? Number(((replied / sent) * 100).toFixed(1)) : 0,
    })
    .eq("id", campaignId);
}

async function updateTemplateMetrics(templateId: string): Promise<void> {
  const { data: events } = await supabase
    .from("email_events")
    .select("event_type, email")
    .eq("template_id", templateId);

  if (!events || events.length === 0) return;

  const uniqueOpens = new Set<string>();
  events.forEach(e => {
    if (e.event_type === "open") uniqueOpens.add(e.email);
  });

  const { count: sentCount } = await supabase
    .from("email_sends")
    .select("*", { count: "exact", head: true })
    .eq("template_id", templateId)
    .eq("status", "sent");

  const sent = sentCount || 0;
  const delivered = events.filter(e => e.event_type === "delivered").length;
  const openRate = delivered > 0 ? Number(((uniqueOpens.size / delivered) * 100).toFixed(1)) : 0;
  const clickCount = events.filter(e => e.event_type === "click").length;
  const replyRate = delivered > 0 ? Number(((clickCount / delivered) * 100).toFixed(1)) : 0;

  await supabase
    .from("email_templates")
    .update({ open_rate: openRate, reply_rate: replyRate })
    .eq("id", templateId);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const events: SendGridEvent[] = await req.json();

    if (!Array.isArray(events) || events.length === 0) {
      return new Response(JSON.stringify({ error: "Empty or invalid events array" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const result = await processEvents(events);

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Webhook processing error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
