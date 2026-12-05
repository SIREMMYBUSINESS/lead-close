/**
 * Sprint 4: NVIDIA NIM, Riva Speech Intelligence, CRM Sync Service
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
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`API error ${response.status}: ${error}`);
  }
  return response.json();
}

async function apiGet<T>(endpoint: string): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${endpoint}`, { method: 'GET', headers });
  if (!response.ok) throw new Error(`API error ${response.status}`);
  return response.json();
}

// Types

export interface TranscriptResult {
  transcript: string;
  speaker: string;
  timestamp: string;
  sentiment: string;
  entities: Array<{ type: string; text: string }>;
  coaching_hints: string[];
  objection_signals: string[];
  buying_signals: string[];
  provider: string;
  latency_ms: number;
}

export interface CoachingRecommendation {
  recommendation: string;
  confidence: number;
  suggested_talk_track: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  customer_state: 'engaged' | 'resistant' | 'neutral';
  coaching_mode: string;
  provider: string;
  latency_ms: number;
}

export interface PostCallAnalysis {
  effectiveness_score: number;
  key_moments: Array<{ timestamp: string; type: string; description: string }>;
  objections: Array<{ objection: string; response_quality: string }>;
  buying_signals: Array<{ signal: string; strength: string }>;
  rep_performance: Record<string, number>;
  improvement_recommendations: string[];
  provider: string;
  latency_ms: number;
}

export interface CRMSyncResult {
  status: string;
  crm_id: string;
  crm_type: string;
  operation: string;
  fields_synced: number;
  mapped_data: Record<string, unknown>;
  latency_ms: number;
}

export interface CRMSyncLogEntry {
  id: string;
  crm_type: string;
  direction: string;
  object_type: string;
  operation: string;
  crm_id: string;
  fields_count: number;
  status: string;
  latency_ms: number;
  created_at: string;
}

export interface NIMChatResult {
  content: string;
  model: string;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
  provider: string;
  latency_ms: number;
}

export interface CallSession {
  id: string;
  lead_name: string;
  company: string;
  status: string;
  coaching_mode: string;
  duration_seconds: number;
  effectiveness_score: number;
  started_at: string;
  ended_at: string | null;
}

export interface NIMUsageEntry {
  model: string;
  operation: string;
  provider: string;
  total_requests: number;
  total_tokens: number;
  avg_latency: number;
  success_rate: number;
}

// Service

export const sprint4Service = {
  /** Analyze a speech transcript segment */
  async transcribe(req: {
    audio_text: string;
    language?: string;
    speaker_label?: string;
    session_id?: string;
  }): Promise<TranscriptResult> {
    return apiPost('/ai/sprint4/transcribe', req);
  },

  /** Generate real-time coaching recommendation */
  async coaching(req: {
    conversation_transcript: Array<{ speaker: string; text: string }>;
    deal_context?: Record<string, unknown>;
    coaching_mode?: string;
    session_id?: string;
  }): Promise<CoachingRecommendation> {
    return apiPost('/ai/sprint4/coaching', req);
  },

  /** Generate post-call analysis */
  async postCallAnalysis(req: {
    conversation_transcript: Array<{ speaker: string; text: string }>;
    call_duration_seconds?: number;
    deal_context?: Record<string, unknown>;
    session_id?: string;
  }): Promise<PostCallAnalysis> {
    return apiPost('/ai/sprint4/post-call-analysis', req);
  },

  /** Sync lead to CRM */
  async crmSyncLead(req: {
    lead_data: Record<string, unknown>;
    crm_type?: string;
    operation?: string;
  }): Promise<CRMSyncResult> {
    return apiPost('/ai/sprint4/crm/sync-lead', req);
  },

  /** Sync activity to CRM */
  async crmSyncActivity(req: {
    activity_type: string;
    activity_data: Record<string, unknown>;
    crm_type?: string;
    crm_lead_id?: string;
  }): Promise<CRMSyncResult> {
    return apiPost('/ai/sprint4/crm/sync-activity', req);
  },

  /** Bulk sync leads to CRM */
  async crmBulkSync(req: {
    leads: Array<Record<string, unknown>>;
    crm_type?: string;
  }): Promise<{ total: number; succeeded: number; failed: number }> {
    return apiPost('/ai/sprint4/crm/bulk-sync', req);
  },

  /** NIM chat completion */
  async nimChat(req: {
    messages: Array<{ role: string; content: string }>;
    model?: string;
    temperature?: number;
    max_tokens?: number;
  }): Promise<NIMChatResult> {
    return apiPost('/ai/sprint4/nim/chat', req);
  },

  /** NIM embedding */
  async nimEmbed(text: string): Promise<{ embedding: number[]; model: string; provider: string }> {
    return apiPost('/ai/sprint4/nim/embed', { text });
  },

  /** NIM entity extraction */
  async nimEntities(text: string, entity_types?: string[]): Promise<{ entities: Array<{ type: string; text: string; confidence: number }>; model: string }> {
    return apiPost('/ai/sprint4/nim/entities', { text, entity_types: entity_types || [] });
  },

  /** Create a call session */
  async createCallSession(req: { lead_name?: string; company?: string; coaching_mode?: string }): Promise<{ session_id: string; status: string }> {
    return apiPost('/ai/sprint4/call-sessions', req);
  },

  /** Get call sessions */
  async getCallSessions(limit: number = 20): Promise<CallSession[]> {
    return apiGet(`/ai/sprint4/call-sessions?limit=${limit}`);
  },

  /** Get NIM usage analytics */
  async getNIMUsage(limit: number = 50): Promise<NIMUsageEntry[]> {
    return apiGet(`/ai/sprint4/nim/usage?limit=${limit}`);
  },

  /** Get CRM sync log */
  async getCRMSyncLog(limit: number = 20): Promise<CRMSyncLogEntry[]> {
    return apiGet(`/ai/sprint4/crm/sync-log?limit=${limit}`);
  },
};
