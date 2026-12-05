import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Outbound fetches are restricted to http(s) web pages, never private ranges.
function isAllowedUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    const host = parsed.hostname;
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "[::1]" ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host) ||
      /\.internal$/.test(host) ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function extractMeta(html: string, name: string): string | undefined {
  const patterns = [
    new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name}["']`, "i"),
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]) return decodeEntities(m[1]).slice(0, 500);
  }
  return undefined;
}

function guessIndustry(text: string): string | undefined {
  const industries: Array<[RegExp, string]> = [
    [/\b(saas|software|platform|api|developer)/i, "Technology"],
    [/\b(fintech|payments|banking|financial|insurance|lending)/i, "Finance"],
    [/\b(health|medical|clinic|patient|pharma|biotech)/i, "Healthcare"],
    [/\b(shop|store|ecommerce|e-commerce|retail|merch)/i, "Retail"],
    [/\b(manufactur|industrial|factory|logistics|supply chain)/i, "Manufacturing"],
    [/\b(education|learning|course|student|training)/i, "Education"],
    [/\b(agenc|consult|marketing|advertising|brand)/i, "Marketing & Consulting"],
    [/\b(restaurant|food|beverage|catering)/i, "Food & Beverage"],
    [/\b(real estate|property|construction|architecture)/i, "Real Estate"],
    [/\b(energy|solar|climate|utility)/i, "Energy"],
  ];
  for (const [pattern, label] of industries) {
    if (pattern.test(text)) return label;
  }
  return undefined;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { company, website } = await req.json().catch(() => ({}));
    if (!company || typeof company !== "string") {
      return new Response(JSON.stringify({ error: "Company name is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Resolve the company's website if not supplied: try direct guess,
    //    then DuckDuckGo's HTML endpoint as a fallback search.
    let siteUrl = typeof website === "string" && website.trim()
      ? (website.startsWith("http") ? website.trim() : `https://${website.trim()}`)
      : `https://${company.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`;

    async function fetchPage(url: string): Promise<string | null> {
      if (!isAllowedUrl(url)) return null;
      try {
        const res = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; LeadCloseBot/1.0)" },
          signal: AbortSignal.timeout(8000),
          redirect: "follow",
        });
        if (!res.ok) return null;
        const html = await res.text();
        return html.slice(0, 300_000);
      } catch {
        return null;
      }
    }

    let html = await fetchPage(siteUrl);
    if (!html) {
      const searchHtml = await fetchPage(
        `https://duckduckgo.com/html/?q=${encodeURIComponent(company + " official website")}`
      );
      if (searchHtml) {
        const linkMatch = searchHtml.match(
          /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>/i
        ) || searchHtml.match(/uddg=([^&"]+)/);
        if (linkMatch?.[1]) {
          let found = decodeURIComponent(linkMatch[1]);
          const uddg = found.match(/uddg=([^&]+)/);
          if (uddg) found = decodeURIComponent(uddg[1]);
          if (isAllowedUrl(found)) {
            siteUrl = found;
            html = await fetchPage(found);
          }
        }
      }
    }

    if (!html) {
      return new Response(
        JSON.stringify({ found: false, error: `Could not reach a website for ${company}` }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Extract real data from the HTML we fetched.
    const title = decodeEntities((html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "").trim());
    const description = extractMeta(html, "description") ?? extractMeta(html, "og:description");
    const linkedin =
      html.match(/https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|in)\/[A-Za-z0-9_-]+/i)?.[0];
    const twitter =
      html.match(/https?:\/\/(?:www\.)?twitter\.com\/[A-Za-z0-9_]+/i)?.[0] ??
      html.match(/https?:\/\/(?:www\.)?x\.com\/[A-Za-z0-9_]+/i)?.[0];
    const industry = guessIndustry(`${title} ${description ?? ""}`);

    // Strip tags for a plain-text about snippet as a last resort.
    let aboutText: string | undefined;
    if (!description) {
      const bodyText = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ");
      aboutText = bodyText.slice(0, 300);
    }

    const host = new URL(siteUrl).hostname.replace(/^www\./, "");

    return new Response(
      JSON.stringify({
        found: true,
        website: siteUrl,
        companyInfo: {
          description: description ?? aboutText,
          headquarters: undefined,
          founded: undefined,
        },
        industry,
        socialProfiles: { linkedin, twitter },
        source: host,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unexpected error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
