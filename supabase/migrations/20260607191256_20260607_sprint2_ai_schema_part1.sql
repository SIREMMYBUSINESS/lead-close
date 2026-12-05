/*
  # Sprint 2: AI Email Generation Schema (Part 1 - Independent tables first)
*/

-- lead_research: AI-researched lead intelligence
CREATE TABLE IF NOT EXISTS lead_research (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_name text NOT NULL,
  lead_email text DEFAULT '',
  company text NOT NULL,
  industry text DEFAULT '',
  job_title text DEFAULT '',
  company_size text DEFAULT '',
  website text DEFAULT '',
  lead_score smallint DEFAULT 0,
  pain_points text[] DEFAULT '{}',
  recent_activity text DEFAULT '',
  opportunity_summary text DEFAULT '',
  recommended_pitch text DEFAULT '',
  personalization_snippets jsonb DEFAULT '[]'::jsonb,
  outreach_angle text DEFAULT '',
  business_opportunities text[] DEFAULT '{}',
  research_data jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'completed' CHECK (status IN ('pending','in_progress','completed','failed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE lead_research ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own lead_research"
  ON lead_research FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own lead_research"
  ON lead_research FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own lead_research"
  ON lead_research FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own lead_research"
  ON lead_research FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_lead_research_user_id ON lead_research(user_id);
CREATE INDEX idx_lead_research_company ON lead_research(company);
CREATE INDEX idx_lead_research_created_at ON lead_research(created_at DESC);

-- email_sequences: multi-step AI-generated follow-up sequences
CREATE TABLE IF NOT EXISTS email_sequences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_research_id uuid REFERENCES lead_research(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text DEFAULT '',
  status text DEFAULT 'draft' CHECK (status IN ('draft','active','paused','completed')),
  total_steps smallint DEFAULT 4,
  current_step smallint DEFAULT 0,
  delay_between_days integer[] DEFAULT '{3,4,3}',
  context_memory jsonb DEFAULT '{}'::jsonb,
  reply_detected boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE email_sequences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email_sequences"
  ON email_sequences FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email_sequences"
  ON email_sequences FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email_sequences"
  ON email_sequences FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own email_sequences"
  ON email_sequences FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_email_sequences_user_id ON email_sequences(user_id);
CREATE INDEX idx_email_sequences_campaign_id ON email_sequences(campaign_id);
CREATE INDEX idx_email_sequences_status ON email_sequences(status);

-- ai_generation_logs: audit trail for all AI operations
CREATE TABLE IF NOT EXISTS ai_generation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  operation text NOT NULL,
  model text DEFAULT '',
  input_summary text DEFAULT '',
  output_summary text DEFAULT '',
  tokens_used integer DEFAULT 0,
  latency_ms integer DEFAULT 0,
  success boolean DEFAULT true,
  error_message text DEFAULT '',
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_generation_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ai_generation_logs"
  ON ai_generation_logs FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ai_generation_logs"
  ON ai_generation_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_ai_gen_logs_user_id ON ai_generation_logs(user_id);
CREATE INDEX idx_ai_gen_logs_operation ON ai_generation_logs(operation);
CREATE INDEX idx_ai_gen_logs_created_at ON ai_generation_logs(created_at DESC);

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_lead_research_updated_at ON lead_research;
CREATE TRIGGER update_lead_research_updated_at
  BEFORE UPDATE ON lead_research FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_sequences_updated_at ON email_sequences;
CREATE TRIGGER update_email_sequences_updated_at
  BEFORE UPDATE ON email_sequences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
