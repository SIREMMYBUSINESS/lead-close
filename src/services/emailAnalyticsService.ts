/**
 * Email Analytics Service
 * Aggregates metrics from email_events and email_sends for dashboard KPIs.
 *
 * Formulas:
 *   Delivery Rate  = delivered / sent * 100
 *   Open Rate      = unique_opens / delivered * 100
 *   Click Rate     = unique_clicks / delivered * 100
 *   Reply Rate     = replies / delivered * 100
 *   Bounce Rate    = bounced / sent * 100
 *   Unsubscribe Rate = unsubscribes / delivered * 100
 */

import { supabase } from '../lib/supabaseClient';

export interface KPIMetrics {
  totalSent: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  replyRate: number;
  unsubscribeRate: number;
  bounceRate: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  totalBounced: number;
  totalUnsubscribed: number;
  totalReplied: number;
  uniqueOpens: number;
  uniqueClicks: number;
}

export interface TemplatePerformance {
  templateId: string;
  templateName: string;
  category: string;
  aiOptimized: boolean;
  totalSent: number;
  openRate: number;
  replyRate: number;
  clickRate: number;
}

export interface ABTestMetrics {
  id: string;
  name: string;
  testType: string;
  status: string;
  variantA: {
    sends: number;
    opens: number;
    clicks: number;
    replies: number;
    unsubscribes: number;
    openRate: number;
    clickRate: number;
  };
  variantB: {
    sends: number;
    opens: number;
    clicks: number;
    replies: number;
    unsubscribes: number;
    openRate: number;
    clickRate: number;
  };
  confidenceLevel: number;
  winner: string;
}

export interface DailyMetricPoint {
  date: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  unsubscribed: number;
}

export const emailAnalyticsService = {
  /**
   * Get overall KPI metrics for the current user
   */
  async getKPIMetrics(dateRange?: { start: string; end: string }): Promise<KPIMetrics> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return getEmptyKPIs();

    let sentQuery = supabase
      .from('email_sends')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'sent');

    if (dateRange) {
      sentQuery = sentQuery.gte('sent_at', dateRange.start).lte('sent_at', dateRange.end);
    }

    const { count: totalSent } = await sentQuery;

    let eventsQuery = supabase
      .from('email_events')
      .select('event_type, email')
      .eq('user_id', user.id);

    if (dateRange) {
      eventsQuery = eventsQuery.gte('timestamp', dateRange.start).lte('timestamp', dateRange.end);
    }

    const { data: events } = await eventsQuery;

    const eventCounts: Record<string, number> = {};
    const uniqueOpens = new Set<string>();
    const uniqueClicks = new Set<string>();

    (events || []).forEach(e => {
      eventCounts[e.event_type] = (eventCounts[e.event_type] || 0) + 1;
      if (e.event_type === 'open') uniqueOpens.add(e.email);
      if (e.event_type === 'click') uniqueClicks.add(e.email);
    });

    const sent = totalSent || 0;
    const delivered = eventCounts['delivered'] || 0;
    const opened = eventCounts['open'] || 0;
    const clicked = eventCounts['click'] || 0;
    const bounced = eventCounts['bounce'] || 0;
    const dropped = eventCounts['dropped'] || 0;
    const spam = eventCounts['spamreport'] || 0;
    const unsubscribed = eventCounts['unsubscribe'] || 0;
    const replied = eventCounts['reply'] || 0;

    return {
      totalSent: sent,
      deliveryRate: sent > 0 ? (delivered / sent) * 100 : 0,
      openRate: delivered > 0 ? (uniqueOpens.size / delivered) * 100 : 0,
      clickRate: delivered > 0 ? (uniqueClicks.size / delivered) * 100 : 0,
      replyRate: delivered > 0 ? (replied / delivered) * 100 : 0,
      unsubscribeRate: delivered > 0 ? (unsubscribed / delivered) * 100 : 0,
      bounceRate: sent > 0 ? ((bounced + dropped) / sent) * 100 : 0,
      totalDelivered: delivered,
      totalOpened: opened,
      totalClicked: clicked,
      totalBounced: bounced + dropped,
      totalUnsubscribed: unsubscribed,
      totalReplied: replied,
      uniqueOpens: uniqueOpens.size,
      uniqueClicks: uniqueClicks.size,
    };
  },

  /**
   * Get per-template performance
   */
  async getTemplatePerformance(): Promise<TemplatePerformance[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: templates } = await supabase
      .from('email_templates')
      .select('id, name, category, ai_optimized')
      .eq('user_id', user.id)
      .eq('is_active', true);

    if (!templates || templates.length === 0) return [];

    const templateIds = templates.map(t => t.id);

    const { data: sendStats } = await supabase
      .from('email_sends')
      .select('template_id, status')
      .eq('user_id', user.id)
      .in('template_id', templateIds);

    const { data: eventStats } = await supabase
      .from('email_events')
      .select('template_id, event_type, email')
      .eq('user_id', user.id)
      .in('template_id', templateIds);

    return templates.map(t => {
      const sends = (sendStats || []).filter(s => s.template_id === t.id);
      const events = (eventStats || []).filter(e => e.template_id === t.id);
      const totalSent = sends.filter(s => s.status === 'sent').length;
      const delivered = events.filter(e => e.event_type === 'delivered').length;
      const uniqueOpens = new Set(events.filter(e => e.event_type === 'open').map(e => e.email)).size;
      const uniqueClicks = new Set(events.filter(e => e.event_type === 'click').map(e => e.email)).size;
      const replies = events.filter(e => e.event_type === 'click').length;
      const unsubscribes = events.filter(e => e.event_type === 'unsubscribe').length;

      return {
        templateId: t.id,
        templateName: t.name,
        category: t.category,
        aiOptimized: t.ai_optimized,
        totalSent,
        openRate: delivered > 0 ? (uniqueOpens / delivered) * 100 : 0,
        replyRate: delivered > 0 ? (replies / delivered) * 100 : 0,
        clickRate: delivered > 0 ? (uniqueClicks / delivered) * 100 : 0,
      };
    });
  },

  /**
   * Get A/B test metrics
   */
  async getABTests(): Promise<ABTestMetrics[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: tests } = await supabase
      .from('ab_tests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    return (tests || []).map(t => {
      const aSends = t.variant_a_sends || 0;
      const bSends = t.variant_b_sends || 0;
      return {
        id: t.id,
        name: t.name,
        testType: t.test_type,
        status: t.status,
        variantA: {
          sends: aSends,
          opens: t.variant_a_opens || 0,
          clicks: t.variant_a_clicks || 0,
          replies: t.variant_a_replies || 0,
          unsubscribes: t.variant_a_unsubscribes || 0,
          openRate: aSends > 0 ? ((t.variant_a_opens || 0) / aSends) * 100 : 0,
          clickRate: aSends > 0 ? ((t.variant_a_clicks || 0) / aSends) * 100 : 0,
        },
        variantB: {
          sends: bSends,
          opens: t.variant_b_opens || 0,
          clicks: t.variant_b_clicks || 0,
          replies: t.variant_b_replies || 0,
          unsubscribes: t.variant_b_unsubscribes || 0,
          openRate: bSends > 0 ? ((t.variant_b_opens || 0) / bSends) * 100 : 0,
          clickRate: bSends > 0 ? ((t.variant_b_clicks || 0) / bSends) * 100 : 0,
        },
        confidenceLevel: t.confidence_level || 0,
        winner: t.winner || '',
      };
    });
  },

  /**
   * Get daily metrics for charting (last 30 days by default)
   */
  async getDailyMetrics(days: number = 30): Promise<DailyMetricPoint[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data } = await supabase
      .from('email_metrics_daily')
      .select('*')
      .eq('user_id', user.id)
      .order('metric_date', { ascending: false })
      .limit(days);

    return (data || []).map(d => ({
      date: d.metric_date,
      sent: d.total_sent,
      delivered: d.total_delivered,
      opened: d.total_opened,
      clicked: d.total_clicked,
      bounced: d.total_bounced,
      unsubscribed: d.total_unsubscribed,
    }));
  },

  /**
   * Refresh daily metrics aggregation (upserts email_metrics_daily)
   */
  async refreshDailyMetrics(date?: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const metricDate = date || new Date().toISOString().split('T')[0];
    const dayStart = `${metricDate}T00:00:00Z`;
    const dayEnd = `${metricDate}T23:59:59Z`;

    const { count: sentCount } = await supabase
      .from('email_sends')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'sent')
      .gte('sent_at', dayStart)
      .lte('sent_at', dayEnd);

    const { data: events } = await supabase
      .from('email_events')
      .select('event_type, email')
      .eq('user_id', user.id)
      .gte('timestamp', dayStart)
      .lte('timestamp', dayEnd);

    const counts: Record<string, number> = {};
    const uniqueOpens = new Set<string>();
    const uniqueClicks = new Set<string>();

    (events || []).forEach(e => {
      counts[e.event_type] = (counts[e.event_type] || 0) + 1;
      if (e.event_type === 'open') uniqueOpens.add(e.email);
      if (e.event_type === 'click') uniqueClicks.add(e.email);
    });

    const totalSent = sentCount || 0;
    const totalDelivered = counts['delivered'] || 0;

    await supabase
      .from('email_metrics_daily')
      .upsert({
        user_id: user.id,
        campaign_id: null,
        template_id: null,
        metric_date: metricDate,
        total_sent: totalSent,
        total_delivered: totalDelivered,
        total_opened: counts['open'] || 0,
        total_clicked: counts['click'] || 0,
        total_replied: 0,
        total_bounced: counts['bounce'] || 0,
        total_dropped: counts['dropped'] || 0,
        total_spam: counts['spamreport'] || 0,
        total_unsubscribed: counts['unsubscribe'] || 0,
        delivery_rate: totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0,
        open_rate: totalDelivered > 0 ? (uniqueOpens.size / totalDelivered) * 100 : 0,
        click_rate: totalDelivered > 0 ? (uniqueClicks.size / totalDelivered) * 100 : 0,
        reply_rate: 0,
        bounce_rate: totalSent > 0 ? ((counts['bounce'] || 0 + counts['dropped'] || 0) / totalSent) * 100 : 0,
        unsubscribe_rate: totalDelivered > 0 ? (counts['unsubscribe'] || 0) / totalDelivered * 100 : 0,
        unique_opens: uniqueOpens.size,
        unique_clicks: uniqueClicks.size,
      }, { onConflict: 'user_id,campaign_id,template_id,metric_date' });
  },
};

function getEmptyKPIs(): KPIMetrics {
  return {
    totalSent: 0, deliveryRate: 0, openRate: 0, clickRate: 0,
    replyRate: 0, unsubscribeRate: 0, bounceRate: 0,
    totalDelivered: 0, totalOpened: 0, totalClicked: 0,
    totalBounced: 0, totalUnsubscribed: 0, totalReplied: 0,
    uniqueOpens: 0, uniqueClicks: 0,
  };
}
