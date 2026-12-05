/*
  # Sprint 4: NVIDIA NIM, Riva Speech Intelligence, CRM Sync, Coaching

  New tables:
  - call_sessions: live and completed call sessions
  - call_transcripts: speech transcript segments with AI analysis
  - call_coaching_events: real-time coaching recommendations
  - crm_sync_log: bidirectional CRM sync audit trail
  - nvidia_nim_requests: NIM API call logs for monitoring
*/

-- call_sessions: tracks live and completed sales calls
CREATE TABLE IF NOT EXISTS call_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  deal_id uuid REFERENCES deals(id) ON DELETE SET NULL,
  lead_name text DEFAULT '',
  company text DEFAULT '',
  status text DEFAULT 'active' CHECK (status IN ('active','completed','failed','cancelled')),
  coaching_mode text DEFAULT 'visual' CHECK (coaching_mode IN ('visual','whisper','silent')),
  duration_seconds integer DEFAULT 0,
  effectiveness_score smallint DEFAULT 0 CHECK (effectiveness_score >= 0 AND effectiveness_score <= 100),
  rep_performance jsonb DEFAULT '{}'::jsonb,
  key_moments jsonb DEFAULT '[]'::jsonb,
  objections jsonb DEFAULT '[]'::jsonb,
  buying_signals jsonb DEFAULT '[]'::jsonb,
  improvement_recommendations text[] DEFAULT '{}',
  call_summary text DEFAULT '',
  nim_models_used text[] DEFAULT '{}',
  total_nim_latency_ms integer DEFAULT 0,
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE call_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own call_sessions"
  ON call_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own call_sessions"
  ON call_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own call_sessions"
  ON call_sessions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own call_sessions"
  ON call_sessions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_call_sessions_user_id ON call_sessions(user_id);
CREATE INDEX idx_call_sessions_status ON call_sessions(status);
CREATE INDEX idx_call_sessions_started_at ON call_sessions(started_at DESC);

-- call_transcripts: speech transcript segments with real-time AI analysis
CREATE TABLE IF NOT EXISTS call_transcripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES call_sessions(id) ON DELETE CASCADE,
  speaker text NOT NULL DEFAULT 'unknown',
  transcript text NOT NULL,
  sentiment text DEFAULT 'neutral' CHECK (sentiment IN ('positive','neutral','negative','mixed')),
  entities jsonb DEFAULT '[]'::jsonb,
  coaching_hints text[] DEFAULT '{}',
  objection_signals text[] DEFAULT '{}',
  buying_signals text[] DEFAULT '{}',
  segment_index integer DEFAULT 0,
  latency_ms integer DEFAULT 0,
  provider text DEFAULT 'nim',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE call_transcripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own call_transcripts"
  ON call_transcripts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own call_transcripts"
  ON call_transcripts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own call_transcripts"
  ON call_transcripts FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_call_transcripts_session_id ON call_transcripts(session_id);
CREATE INDEX idx_call_transcripts_user_id ON call_transcripts(user_id);
CREATE INDEX idx_call_transcripts_created_at ON call_transcripts(created_at);

-- call_coaching_events: real-time AI coaching recommendations during calls
CREATE TABLE IF NOT EXISTS call_coaching_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES call_sessions(id) ON DELETE CASCADE,
  recommendation text NOT NULL,
  confidence smallint DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 100),
  suggested_talk_track text DEFAULT '',
  urgency text DEFAULT 'low' CHECK (urgency IN ('low','medium','high','critical')),
  customer_state text DEFAULT 'neutral' CHECK (customer_state IN ('engaged','resistant','neutral')),
  coaching_mode text DEFAULT 'visual',
  accepted boolean DEFAULT NULL,
  provider text DEFAULT 'nim',
  latency_ms integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE call_coaching_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own call_coaching_events"
  ON call_coaching_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own call_coaching_events"
  ON call_coaching_events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own call_coaching_events"
  ON call_coaching_events FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_coaching_events_session_id ON call_coaching_events(session_id);
CREATE INDEX idx_coaching_events_user_id ON call_coaching_events(user_id);

-- crm_sync_log: bidirectional CRM sync audit trail
CREATE TABLE IF NOT EXISTS crm_sync_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  crm_type text NOT NULL CHECK (crm_type IN ('salesforce','hubspot','pipedrive','zoho')),
  direction text NOT NULL CHECK (direction IN ('outbound','inbound')),
  object_type text NOT NULL DEFAULT 'lead' CHECK (object_type IN ('lead','contact','deal','activity','note')),
  operation text NOT NULL DEFAULT 'upsert' CHECK (operation IN ('create','update','upsert','delete')),
  local_id text DEFAULT '',
  crm_id text DEFAULT '',
  fields_synced jsonb DEFAULT '{}'::jsonb,
  fields_count integer DEFAULT 0,
  conflicts jsonb DEFAULT '[]'::jsonb,
  conflict_resolutions jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'success' CHECK (status IN ('success','failed','conflict','partial')),
  error_message text DEFAULT '',
  latency_ms integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE crm_sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own crm_sync_log"
  ON crm_sync_log FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own crm_sync_log"
  ON crm_sync_log FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_crm_sync_user_id ON crm_sync_log(user_id);
CREATE INDEX idx_crm_sync_crm_type ON crm_sync_log(crm_type);
CREATE INDEX idx_crm_sync_created_at ON crm_sync_log(created_at DESC);

-- nvidia_nim_requests: NIM API call monitoring and analytics
CREATE TABLE IF NOT EXISTS nvidia_nim_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  model text NOT NULL,
  operation text NOT NULL,
  input_tokens integer DEFAULT 0,
  output_tokens integer DEFAULT 0,
  total_tokens integer DEFAULT 0,
  latency_ms integer DEFAULT 0,
  provider text DEFAULT 'nim' CHECK (provider IN ('nim','openai_fallback','template_fallback')),
  success boolean DEFAULT true,
  error_message text DEFAULT '',
  session_id uuid REFERENCES call_sessions(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE nvidia_nim_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own nvidia_nim_requests"
  ON nvidia_nim_requests FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own nvidia_nim_requests"
  ON nvidia_nim_requests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_nim_req_user_id ON nvidia_nim_requests(user_id);
CREATE INDEX idx_nim_req_model ON nvidia_nim_requests(model);
CREATE INDEX idx_nim_req_created_at ON nvidia_nim_requests(created_at DESC);

-- Trigger for call_sessions updated_at
DROP TRIGGER IF EXISTS update_call_sessions_updated_at ON call_sessions;
CREATE TRIGGER update_call_sessions_updated_at
  BEFORE UPDATE ON call_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
