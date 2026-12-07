import { supabase } from '../lib/supabaseClient';

export interface CallSessionRecord {
  id: string;
  status: string;
  coaching_mode: string;
}

export interface PastCallSession {
  id: string;
  coaching_mode: string;
  duration_seconds: number;
  started_at: string;
}

export async function listCompletedSessions(limit = 20): Promise<PastCallSession[]> {
  const { data, error } = await supabase
    .from('call_sessions')
    .select('id, coaching_mode, duration_seconds, started_at')
    .eq('status', 'completed')
    .order('started_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createCallSession(coachingMode: 'silent' | 'whisper' | 'visual'): Promise<CallSessionRecord> {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    throw new Error('You need to be signed in to start a coaching session.');
  }

  const { data, error } = await supabase
    .from('call_sessions')
    .insert({
      user_id: user.id,
      coaching_mode: coachingMode,
      status: 'active',
    })
    .select('id, status, coaching_mode')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function endCallSession(sessionId: string, durationSeconds: number): Promise<void> {
  const { error } = await supabase
    .from('call_sessions')
    .update({
      status: 'completed',
      duration_seconds: durationSeconds,
      ended_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', sessionId);

  if (error) throw new Error(error.message);
}
