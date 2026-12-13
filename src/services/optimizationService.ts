/**
 * Sprint 3: Autonomous Optimization & Revenue Intelligence Service
 * Client-side service for AI optimization endpoints.
 */

import { supabase } from '../lib/supabaseClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://lead-to-close-autonomous.up.railway.app';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || '';
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
}

async function apiPost<T>(endpoint: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST', headers, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

async function apiGet<T>(endpoint: string): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${endpoint}`, { method: 'GET', headers });
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

// Types

export interface ReplyAnalysisRequest {
  reply_text: string;
  lead_name?: string;
  company?: string;
  original_subject?: string;
}

export interface ReplyAnalysisResult {
  intent: string;
  confidence: number;
  sentiment: string;
  key_phrases: string[];
  recommended_action: string;
  follow_up_template: string;
  opportunity_score: number;
  crm_update: Record<string, unknown>;
}

export interface ConversionPredictionRequest {
  lead_score?: number;
  email_open_rate?: number;
  email_click_rate?: number;
  email_reply_rate?: number;
  website_visits?: number;
  content_downloads?: number;
  webinar_attendance?: number;
  pricing_page_views?: number;
  industry?: string;
  company_size?: string;
}

export interface ConversionPredictionResult {
  reply_probability: number;
  meeting_probability: number;
  close_probability: number;
  priority: 'high' | 'medium' | 'low';
  reasoning: string[];
  top_drivers: Array<{ feature: string; contribution: number; impact: string }>;
  features: Record<string, number>;
  feature_contributions: Record<string, { value: number; weight: number; contribution: number; impact: string }>;
  prediction_confidence: number;
  model_version: string;
}

export interface SendTimeRequest {
  industry?: string;
  company_size?: string;
  timezone?: string;
  historical_opens?: number;
  historical_clicks?: number;
  historical_replies?: number;
}

export interface SendTimeResult {
  best_send_time: string;
  best_send_day: string;
  confidence: number;
  hourly_distribution: Record<string, number>;
  day_distribution: Record<string, number>;
  model_data: Record<string, unknown>;
}

export interface ABVariant {
  variant_label: string;
  variant_content: Record<string, unknown>;
  variant_type: string;
  approach: string;
  sends?: number;
  opens?: number;
  clicks?: number;
  replies?: number;
  conversions?: number;
}

export interface ABTestEvaluation {
  status: string;
  winner: string | null;
  confidence: number;
  test_metric: string;
  variants_ranked: Array<{
    variant_label: string;
    calculated_rate: number;
    sends: number;
    successes: number;
  }>;
  statistical_details: {
    z_score: number;
    p_value: number;
    significant: boolean;
    confidence: number;
  };
  recommendation: string;
}

export interface RevenueIntelligence {
  pipeline_generated: number;
  meetings_booked: number;
  revenue_influenced: number;
  ai_conversion_score: number;
  avg_reply_probability: number;
  avg_response_time_hours: number;
  outreach_efficiency_score: number;
}

export interface OptimizationHistoryEntry {
  id: string;
  optimization_type: string;
  entity_type: string;
  entity_id: string;
  metric_before: number;
  metric_after: number;
  improvement_pct: number;
  confidence: number;
  reasoning: string;
  applied_automatically: boolean;
  created_at: string;
}

// Service

const clamp = (v: number, min = 0, max = 100) => Math.max(min, Math.min(max, v));

const KEYWORD_INTENTS: Array<{ intent: string; sentiment: string; keywords: string[]; action: string; followUp: string; score: number }> = [
  {
    intent: 'interested', sentiment: 'positive',
    keywords: ['interested', 'sounds good', 'tell me more', 'let\'s talk', 'happy to', 'learn more', 'schedule'],
    action: 'Send a booking link and propose 2 concrete time slots within 48 hours.',
    followUp: 'Great to hear you\'re interested! Would Tuesday or Thursday afternoon work for a quick 20-minute call?',
    score: 85,
  },
  {
    intent: 'pricing_request', sentiment: 'positive',
    keywords: ['pricing', 'cost', 'how much', 'quote', 'budget', 'price'],
    action: 'Share the pricing tier that fits their size and offer a tailored walkthrough.',
    followUp: 'Happy to share pricing. Based on your team size, the Growth plan is usually the best fit — here\'s a quick breakdown.',
    score: 75,
  },
  {
    intent: 'book_demo', sentiment: 'positive',
    keywords: ['demo', 'walkthrough', 'show me', 'see it in action', 'trial'],
    action: 'Confirm the demo and send a calendar invite with an agenda.',
    followUp: 'Let\'s get that demo on the calendar. I\'ll tailor it to your use case — any specific workflows you want covered?',
    score: 90,
  },
  {
    intent: 'objection', sentiment: 'negative',
    keywords: ['concern', 'worried', 'issue', 'problem', 'however', 'but', 'switching', 'migration'],
    action: 'Address the objection directly with proof: case study, security doc, or ROI numbers.',
    followUp: 'Totally understand the concern. Here\'s how a similar team handled that transition, plus the numbers they saw.',
    score: 55,
  },
  {
    intent: 'not_interested', sentiment: 'negative',
    keywords: ['not interested', 'no thank', 'pass', 'remove me', 'unsubscribe', 'stop emailing'],
    action: 'Respect the decision: mark as not interested, stop the sequence, and ask if a future check-in is welcome.',
    followUp: 'Understood — I\'ll stop reaching out. If priorities change, I\'m happy to reconnect down the road.',
    score: 10,
  },
  {
    intent: 'out_of_office', sentiment: 'neutral',
    keywords: ['out of office', 'vacation', 'pto', 'away until', 'on leave', 'back from'],
    action: 'Note the return date and schedule the follow-up for the day after.',
    followUp: 'Thanks for letting me know! I\'ll follow up shortly after you\'re back.',
    score: 45,
  },
  {
    intent: 'referral', sentiment: 'positive',
    keywords: ['colleague', 'coworker', 'better person', 'cc', 'forward', 'right person'],
    action: 'Thank them, then reach out to the referred contact referencing this thread.',
    followUp: 'Thanks for pointing me in the right direction — I\'ll reach out to them directly and mention our conversation.',
    score: 60,
  },
  {
    intent: 'follow_up_request', sentiment: 'neutral',
    keywords: ['circle back', 'follow up', 'next quarter', 'later', 'revisit', 'not right now'],
    action: 'Set a reminder for the timeframe they mentioned and confirm it briefly.',
    followUp: 'Sounds good — I\'ll check back in at that time. Anything I can send in the meantime?',
    score: 40,
  },
];

function extractKeyPhrases(text: string): string[] {
  const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'you', 'our', 'are', 'but', 'not', 'have', 'was', 'from', 'would', 'your', 'about', 'there', 'their']);
  const words = text.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length > 4 && !stop.has(w));
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w);
}

export const optimizationService = {
  /** Classify reply intent with keyword matching and persist the result */
  async analyzeReply(req: ReplyAnalysisRequest): Promise<ReplyAnalysisResult> {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('You need to be signed in to analyze replies.');

    const text = req.reply_text.toLowerCase();
    let best = KEYWORD_INTENTS.find(entry => entry.keywords.some(k => text.includes(k)));
    let matchedKeywords = best ? best.keywords.filter(k => text.includes(k)).length : 0;
    if (!best) {
      best = {
        intent: 'other', sentiment: 'neutral',
        keywords: [], action: 'Review the reply manually to judge intent and next steps.',
        followUp: 'Thanks for the reply — could you share a bit more about where things stand?', score: 50,
      };
    }
    const confidence = clamp(Math.round(55 + matchedKeywords * 12));

    const result: ReplyAnalysisResult = {
      intent: best.intent,
      confidence,
      sentiment: best.sentiment,
      key_phrases: extractKeyPhrases(req.reply_text),
      recommended_action: best.action,
      follow_up_template: best.followUp,
      opportunity_score: best.score,
      crm_update: { lead_name: req.lead_name || '', company: req.company || '', intent: best.intent },
    };

    const { error } = await supabase.from('reply_analysis').insert({
      user_id: user.id,
      lead_email: '',
      lead_name: req.lead_name || '',
      company: req.company || '',
      reply_text: req.reply_text,
      intent: best.intent as never,
      confidence,
      recommended_action: best.action,
      opportunity_score: best.score,
      sentiment: best.sentiment as never,
      key_phrases: result.key_phrases,
      follow_up_template: best.followUp,
      crm_update: result.crm_update,
    });
    if (error) throw new Error(error.message);
    return result;
  },

  /** Score-based conversion prediction with transparent weighting, persisted for history */
  async predictConversion(req: ConversionPredictionRequest): Promise<ConversionPredictionResult> {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('You need to be signed in to predict conversions.');

    const features: Record<string, number> = {
      lead_score: req.lead_score ?? 0,
      email_open_rate: req.email_open_rate ?? 0,
      email_click_rate: req.email_click_rate ?? 0,
      email_reply_rate: req.email_reply_rate ?? 0,
      website_visits: req.website_visits ?? 0,
      pricing_page_views: req.pricing_page_views ?? 0,
      webinar_attendance: req.webinar_attendance ?? 0,
    };
    const norm = (v: number, cap: number) => clamp(v / cap);
    const weights: Record<string, number> = {
      lead_score: 0.30, email_open_rate: 0.10, email_click_rate: 0.12, email_reply_rate: 0.18,
      website_visits: 0.08, pricing_page_views: 0.14, webinar_attendance: 0.08,
    };
    const signal = Object.entries(weights).reduce((sum, [k, w]) => sum + w * norm(features[k], k === 'lead_score' ? 100 : k === 'website_visits' ? 20 : 100), 0);

    const reply_probability = Math.round(clamp(signal * 100));
    const meeting_probability = Math.round(clamp(reply_probability * 0.55));
    const close_probability = Math.round(clamp(meeting_probability * 0.4));
    const priority: 'high' | 'medium' | 'low' = reply_probability >= 65 ? 'high' : reply_probability >= 40 ? 'medium' : 'low';

    const top_drivers = Object.entries(weights)
      .map(([feature, weight]) => ({
        feature,
        contribution: Math.round(weight * norm(features[feature], feature === 'lead_score' ? 100 : feature === 'website_visits' ? 20 : 100) * 100),
        impact: weight * norm(features[feature], feature === 'lead_score' ? 100 : feature === 'website_visits' ? 20 : 100) > 0.2 ? 'high' : weight * norm(features[feature], feature === 'lead_score' ? 100 : feature === 'website_visits' ? 20 : 100) > 0.08 ? 'medium' : 'low',
      }))
      .sort((a, b) => b.contribution - a.contribution)
      .slice(0, 4);

    const reasoning: string[] = [];
    if ((req.lead_score ?? 0) >= 70) reasoning.push(`Strong lead score (${req.lead_score}) indicates a well-qualified prospect.`);
    else if ((req.lead_score ?? 0) < 45) reasoning.push(`Low lead score (${req.lead_score}) suggests limited qualification so far.`);
    if ((req.email_reply_rate ?? 0) > 0) reasoning.push('Past replies to outreach are the single strongest buying signal.');
    if ((req.pricing_page_views ?? 0) > 0) reasoning.push('Pricing page activity shows active purchase evaluation.');
    if ((req.website_visits ?? 0) > 5) reasoning.push('Repeated website visits indicate sustained interest.');
    if (reasoning.length === 0) reasoning.push('Limited engagement signals so far — nurture before pushing for a meeting.');

    const result: ConversionPredictionResult = {
      reply_probability,
      meeting_probability,
      close_probability,
      priority,
      reasoning,
      top_drivers,
      features,
      feature_contributions: {},
      prediction_confidence: Math.round(clamp(60 + Object.values(features).filter(v => v > 0).length * 5)),
      model_version: 'v1-local',
    };

    const { error } = await supabase.from('conversion_predictions').insert({
      user_id: user.id,
      lead_score: req.lead_score ?? 0,
      industry: req.industry || '',
      reply_probability,
      meeting_probability,
      close_probability,
      features,
      model_version: 'v1-local',
      prediction_confidence: result.prediction_confidence,
    });
    if (error) throw new Error(error.message);
    return result;
  },

  /** Best send time derived from real open/click history in the database */
  async predictSendTime(req: SendTimeRequest): Promise<SendTimeResult> {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) throw new Error('You need to be signed in to predict send times.');

    const { data: events, error: eventsError } = await supabase
      .from('email_events')
      .select('event_type, timestamp')
      .in('event_type', ['open', 'click']);

    let hourly: Record<string, number> = {};
    let daily: Record<string, number> = {};
    let sampleSize = 0;
    if (eventsError) throw new Error(eventsError.message);
    for (const e of events ?? []) {
      sampleSize++;
      const d = new Date(e.timestamp);
      const h = String(d.getHours());
      const day = d.toLocaleDateString('en-US', { weekday: 'long' });
      hourly[h] = (hourly[h] || 0) + 1;
      daily[day] = (daily[day] || 0) + 1;
    }

    let bestHour = '10', bestDay = 'Tuesday', confidence = 40;
    if (sampleSize >= 10) {
      bestHour = Object.entries(hourly).sort((a, b) => b[1] - a[1])[0][0];
      bestDay = Object.entries(daily).sort((a, b) => b[1] - a[1])[0][0];
      const total = Object.values(hourly).reduce((s, v) => s + v, 0);
      confidence = clamp(Math.round(45 + (sampleSize / (total || 1)) * 50), 45, 95);
    }

    const result: SendTimeResult = {
      best_send_time: bestHour.padStart(2, '0') + ':00',
      best_send_day: bestDay,
      confidence,
      hourly_distribution: hourly,
      day_distribution: daily,
      model_data: { sample_size: sampleSize, source: sampleSize >= 10 ? 'email_events' : 'defaults', industry: req.industry || '' },
    };

    const { error } = await supabase.from('send_time_predictions').insert({
      user_id: user.id,
      industry: req.industry || '',
      company_size: req.company_size || '',
      timezone: req.timezone || 'UTC',
      best_send_time: `${bestHour.padStart(2, '0')}:00:00`,
      best_send_day: bestDay,
      confidence,
      historical_opens: req.historical_opens ?? 0,
      historical_clicks: req.historical_clicks ?? 0,
      historical_replies: req.historical_replies ?? 0,
      model_data: result.model_data,
    });
    if (error) throw new Error(error.message);
    return result;
  },

  /** Evaluate an A/B test */
  async evaluateABTest(req: {
    test_id: string;
    variants: Array<Record<string, unknown>>;
    test_metric?: string;
    min_sample_size?: number;
    confidence_threshold?: number;
  }): Promise<ABTestEvaluation> {
    return apiPost('/ai/optimization/ab-test/evaluate', req);
  },

  /** Generate A/B test variants */
  async generateABVariants(req: {
    base_content: string;
    variant_type?: string;
    lead_name?: string;
    company?: string;
    industry?: string;
    num_variants?: number;
  }): Promise<{ variants: ABVariant[] }> {
    return apiPost('/ai/optimization/ab-test/generate-variants', req);
  },

  /** Get revenue intelligence summary, computed from stored attribution and prediction data */
  async getRevenueIntelligence(): Promise<RevenueIntelligence> {
    const [attributionRes, predictionsRes] = await Promise.all([
      supabase
        .from('revenue_attribution')
        .select('pipeline_generated, meetings_booked, revenue_influenced, ai_conversion_score, avg_response_time_hours, outreach_efficiency_score'),
      supabase
        .from('conversion_predictions')
        .select('reply_probability'),
    ]);

    if (attributionRes.error) throw new Error(attributionRes.error.message);
    if (predictionsRes.error) throw new Error(predictionsRes.error.message);

    const rows = attributionRes.data ?? [];
    const predictions = predictionsRes.data ?? [];
    const n = rows.length || 1;
    const avg = (sum: number, count: number) => (count > 0 ? sum / count : 0);

    return {
      pipeline_generated: rows.reduce((s, r) => s + (r.pipeline_generated || 0), 0),
      meetings_booked: rows.reduce((s, r) => s + (r.meetings_booked || 0), 0),
      revenue_influenced: rows.reduce((s, r) => s + (r.revenue_influenced || 0), 0),
      ai_conversion_score: Math.round(avg(rows.reduce((s, r) => s + (r.ai_conversion_score || 0), 0), rows.length)),
      avg_reply_probability: Math.round(avg(predictions.reduce((s, r) => s + (r.reply_probability || 0), 0), predictions.length)),
      avg_response_time_hours: Math.round(avg(rows.reduce((s, r) => s + (r.avg_response_time_hours || 0), 0), rows.length) * 10) / 10,
      outreach_efficiency_score: Math.round(avg(rows.reduce((s, r) => s + (r.outreach_efficiency_score || 0), 0), rows.length)),
    };
  },

  /** Get optimization history from the database */
  async getOptimizationHistory(limit: number = 20): Promise<OptimizationHistoryEntry[]> {
    const { data, error } = await supabase
      .from('optimization_history')
      .select('id, optimization_type, entity_type, entity_id, metric_before, metric_after, improvement_pct, confidence, reasoning, applied_automatically, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data ?? []) as OptimizationHistoryEntry[];
  },

  /** Get recent reply analyses */
  async getReplyAnalyses(limit: number = 20): Promise<any[]> {
    return apiGet(`/ai/optimization/reply-analysis?limit=${limit}`);
  },

  /** Get recent conversion predictions */
  async getConversionPredictions(limit: number = 20): Promise<any[]> {
    return apiGet(`/ai/optimization/conversion-predictions?limit=${limit}`);
  },
};
