/**
 * Sprint 6: Agent Orchestration Service
 * TypeScript client for autonomous agent pipeline execution.
 */

import { supabase } from '../lib/supabaseClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export type AgentRunStatus = 'running' | 'paused' | 'success' | 'failed' | 'timeout' | 'cancelled';

export interface AgentRun {
  run_id: string;
  pipeline_type: string;
  status: AgentRunStatus;
  started_at: string;
  completed_at?: string;
  total_duration_ms?: number;
  agent_count: number;
  final_output?: Record<string, any>;
  error?: string;
  steps?: AgentRunStep[];
}

export interface AgentRunStep {
  step_name: string;
  agent_name: string;
  status: AgentRunStatus;
  started_at: string;
  completed_at?: string;
  duration_ms?: number;
  output?: Record<string, any>;
  error?: string;
}

export interface AgentStatus {
  name: string;
  status: string;
  description: string;
}

export interface PipelineInfo {
  name: string;
  agents: number;
  avg_duration_ms: number;
}

export interface AgentSystemStatus {
  status: string;
  agents: AgentStatus[];
  pipelines: PipelineInfo[];
  timestamp: string;
}

export interface NewLeadPipelineRequest {
  lead_id: string;
  lead_name: string;
  email: string;
  company: string;
  industry?: string;
  job_title?: string;
  company_size?: string;
  website?: string;
  phone?: string;
  source?: string;
  crm_type?: string;
  priority?: 'normal' | 'high' | 'urgent';
}

export interface ReplyPipelineRequest {
  lead_id: string;
  lead_name: string;
  email: string;
  company: string;
  reply_text: string;
  original_subject?: string;
  crm_type?: string;
}

export interface CallAnalysisRequest {
  lead_id: string;
  lead_name: string;
  company: string;
  transcript: Array<{ speaker: string; text: string }>;
  duration_seconds?: number;
  crm_type?: string;
  crm_lead_id?: string;
  deal_context?: Record<string, any>;
}

export interface OptimizationCycleRequest {
  lead_ids: string[];
  ab_test_variants?: Array<Record<string, any>>;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiCall<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export const agentOrchestrationService = {
  // Pipeline execution
  async runNewLeadPipeline(request: NewLeadPipelineRequest): Promise<AgentRun> {
    return apiCall<AgentRun>('/agents/pipeline/new-lead', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  async runReplyPipeline(request: ReplyPipelineRequest): Promise<AgentRun> {
    return apiCall<AgentRun>('/agents/pipeline/reply', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  async runCallAnalysisPipeline(request: CallAnalysisRequest): Promise<AgentRun> {
    return apiCall<AgentRun>('/agents/pipeline/call-analysis', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  async runOptimizationCycle(request: OptimizationCycleRequest): Promise<AgentRun> {
    return apiCall<AgentRun>('/agents/pipeline/optimization-cycle', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  // Monitoring
  async getActiveRuns(): Promise<{ active_runs: AgentRun[] }> {
    return apiCall<{ active_runs: AgentRun[] }>('/agents/runs/active');
  },

  async getRunHistory(limit = 20, offset = 0): Promise<{ runs: AgentRun[]; total: number }> {
    return apiCall<{ runs: AgentRun[]; total: number }>(
      `/agents/runs/history?limit=${limit}&offset=${offset}`
    );
  },

  async getRunDetails(runId: string): Promise<AgentRun> {
    return apiCall<AgentRun>(`/agents/runs/${runId}`);
  },

  async cancelRun(runId: string): Promise<AgentRun> {
    return apiCall<AgentRun>(`/agents/runs/${runId}/cancel`, {
      method: 'POST',
    });
  },

  async pauseRun(runId: string): Promise<AgentRun> {
    return apiCall<AgentRun>(`/agents/runs/${runId}/pause`, {
      method: 'POST',
    });
  },

  async resumeRun(runId: string): Promise<AgentRun> {
    return apiCall<AgentRun>(`/agents/runs/${runId}/resume`, {
      method: 'POST',
    });
  },

  async retryRun(runId: string): Promise<AgentRun> {
    return apiCall<AgentRun>(`/agents/runs/${runId}/retry`, {
      method: 'POST',
    });
  },

  async getAgentStatus(): Promise<AgentSystemStatus> {
    return apiCall<AgentSystemStatus>('/agents/status');
  },

  // Real-time subscription to agent runs
  subscribeToAgentRuns(callback: (run: AgentRun) => void) {
    return supabase
      .channel('agent_runs_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'agent_runs',
        },
        (payload) => {
          callback(payload.new as AgentRun);
        }
      )
      .subscribe();
  },

  // Agent schedules
  async getSchedules(): Promise<Array<{
    id: string;
    agent_name: string;
    pipeline_type: string;
    schedule_cron: string;
    is_active: boolean;
    last_run_at?: string;
    next_run_at?: string;
  }>> {
    const { data, error } = await supabase
      .from('agent_schedules')
      .select('*')
      .order('next_run_at', { ascending: true });

    if (error) throw error;
    return data || [];
  },

  async createSchedule(schedule: {
    agent_name: string;
    pipeline_type: string;
    schedule_cron: string;
    config?: Record<string, any>;
  }): Promise<void> {
    const { error } = await supabase
      .from('agent_schedules')
      .insert([schedule]);

    if (error) throw error;
  },

  async updateSchedule(id: string, updates: {
    schedule_cron?: string;
    is_active?: boolean;
    config?: Record<string, any>;
  }): Promise<void> {
    const { error } = await supabase
      .from('agent_schedules')
      .update(updates)
      .eq('id', id);

    if (error) throw error;
  },

  async deleteSchedule(id: string): Promise<void> {
    const { error } = await supabase
      .from('agent_schedules')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // Agent triggers
  async getTriggers(): Promise<Array<{
    id: string;
    trigger_type: string;
    pipeline_type: string;
    is_active: boolean;
    conditions?: Record<string, any>;
  }>> {
    const { data, error } = await supabase
      .from('agent_triggers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async createTrigger(trigger: {
    trigger_type: string;
    pipeline_type: string;
    conditions?: Record<string, any>;
  }): Promise<void> {
    const { error } = await supabase
      .from('agent_triggers')
      .insert([trigger]);

    if (error) throw error;
  },

  async deleteTrigger(id: string): Promise<void> {
    const { error } = await supabase
      .from('agent_triggers')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};
