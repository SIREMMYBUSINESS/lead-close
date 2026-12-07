/**
 * AI Email Generation Service
 * Client-side service for the Sprint 2 AI-powered email generation pipeline.
 * Calls the FastAPI /ai/* endpoints.
 */

import { supabase } from '../lib/supabaseClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://lead-to-close-autonomous.up.railway.app';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || '';
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  };
}

export interface LeadInput {
  lead_name: string;
  company: string;
  industry?: string;
  job_title?: string;
  company_size?: string;
  website?: string;
  lead_score?: number;
  pain_points?: string[];
  recent_activity?: string;
}

export interface EmailGenerationRequest extends LeadInput {
  personalization_level: 1 | 2 | 3;
  tone: 'professional' | 'casual' | 'friendly' | 'formal' | 'enthusiastic';
  email_type: 'introduction' | 'follow_up' | 'case_study' | 're_engagement' | 'demo_request' | 'value_reinforcement' | 'final_follow_up' | 'custom';
  campaign_id?: string;
}

export interface GeneratedEmail {
  subject: string;
  email_body: string;
  cta: string;
  confidence_score: number;
  quality_score: number;
  spam_risk: 'low' | 'medium' | 'high';
  is_recommended: boolean;
  subject_variants: SubjectVariant[];
  quality_details: QualityDetails;
  improvement_suggestions: string[];
  lead_research: LeadResearch;
  latency_ms: number;
}

export interface SubjectVariant {
  variant_text: string;
  variant_type: 'curiosity' | 'benefit' | 'question' | 'problem_solution' | 'social_proof';
  predicted_open_rate: number;
  spam_risk_score: number;
  confidence_score: number;
}

export interface QualityDetails {
  relevance: number;
  personalization: number;
  clarity: number;
  professionalism: number;
  spam_likelihood: number;
  cta_quality: number;
}

export interface LeadResearch {
  opportunity_summary: string;
  pain_points: string[];
  recommended_pitch: string;
  personalization_snippets: string[];
  outreach_angle: string;
  business_opportunities: string[];
}

export interface FollowupSequence {
  sequence_name: string;
  steps: SequenceStep[];
}

export interface SequenceStep {
  step_number: number;
  email_type: string;
  subject: string;
  email_body: string;
  cta: string;
  delay_days: number;
}

export interface QualityReview {
  quality_score: number;
  spam_risk: 'low' | 'medium' | 'high';
  is_recommended: boolean;
  scores: QualityDetails;
  improvement_suggestions: string[];
}

export interface GeneratedEmailRecord {
  id: string;
  lead_name: string;
  company: string;
  industry: string;
  personalization_level: number;
  email_type: string;
  subject: string;
  cta: string;
  tone: string;
  confidence_score: number;
  quality_score: number;
  spam_risk: string;
  is_recommended: boolean;
  status: string;
  created_at: string;
}

async function apiCall<T>(endpoint: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API error ${response.status}: ${error}`);
  }

  return response.json();
}

async function apiGet<T>(endpoint: string): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}`);
  }

  return response.json();
}

export const aiEmailService = {
  /**
   * Full AI email generation pipeline: research -> write -> subjects -> review
   */
  async generateEmail(req: EmailGenerationRequest): Promise<GeneratedEmail> {
    return apiCall<GeneratedEmail>('/ai/generate-email', req);
  },

  /**
   * Lead research intelligence only
   */
  async researchLead(req: LeadInput): Promise<LeadResearch> {
    return apiCall<LeadResearch>('/ai/research-lead', req);
  },

  /**
   * Subject line variant generation
   */
  async generateSubjects(req: {
    lead_name: string;
    company: string;
    industry?: string;
    email_topic?: string;
    generated_email_id?: string;
  }): Promise<{ variants: SubjectVariant[]; latency_ms: number }> {
    return apiCall('/ai/generate-subjects', req);
  },

  /**
   * Follow-up sequence generation
   */
  async generateSequence(req: LeadInput & {
    tone?: string;
    total_steps?: number;
    campaign_id?: string;
  }): Promise<FollowupSequence> {
    return apiCall<FollowupSequence>('/ai/generate-sequence', req);
  },

  /**
   * Quality review for an existing email
   */
  async reviewQuality(req: {
    subject: string;
    email_body: string;
    cta?: string;
    lead_name?: string;
    company?: string;
    industry?: string;
  }): Promise<QualityReview> {
    return apiCall<QualityReview>('/ai/review-quality', req);
  },

  /**
   * Get recent AI-generated emails
   */
  async getGeneratedEmails(limit: number = 20): Promise<GeneratedEmailRecord[]> {
    const { data, error } = await supabase
      .from('ai_generated_emails')
      .select('id, lead_name, company, industry, personalization_level, email_type, subject, cta, tone, confidence_score, quality_score, spam_risk, is_recommended, status, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return (data ?? []) as GeneratedEmailRecord[];
  },

  /**
   * Get recent lead researches
   */
  async getLeadResearches(limit: number = 20): Promise<any[]> {
    return apiGet(`/ai/lead-research?limit=${limit}`);
  },

  /**
   * Get email sequences
   */
  async getSequences(limit: number = 20): Promise<any[]> {
    return apiGet(`/ai/sequences?limit=${limit}`);
  },
};
