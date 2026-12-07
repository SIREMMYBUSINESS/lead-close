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

export const optimizationService = {
  /** Classify reply intent */
  async analyzeReply(req: ReplyAnalysisRequest): Promise<ReplyAnalysisResult> {
    return apiPost('/ai/optimization/analyze-reply', req);
  },

  /** Predict conversion probabilities */
  async predictConversion(req: ConversionPredictionRequest): Promise<ConversionPredictionResult> {
    return apiPost('/ai/optimization/predict-conversion', req);
  },

  /** Predict optimal send time */
  async predictSendTime(req: SendTimeRequest): Promise<SendTimeResult> {
    return apiPost('/ai/optimization/predict-send-time', req);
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

  /** Get optimization history */
  async getOptimizationHistory(limit: number = 20): Promise<OptimizationHistoryEntry[]> {
    return apiGet(`/ai/optimization/optimization-history?limit=${limit}`);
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
