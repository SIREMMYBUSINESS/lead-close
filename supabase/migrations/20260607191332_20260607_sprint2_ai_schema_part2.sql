/*
  # Sprint 2: AI Email Generation Schema (Part 2 - Dependent tables)
*/

-- ai_generated_emails: records of AI-generated email content
CREATE TABLE IF NOT EXISTS ai_generated_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_research_id uuid REFERENCES lead_research(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  template_id uuid REFERENCES email_templates(id) ON DELETE SET NULL,
  sequence_id uuid REFERENCES email_sequences(id) ON DELETE SET NULL,
  lead_name text DEFAULT '',
  lead_email text DEFAULT '',
  company text DEFAULT '',
  industry text DEFAULT '',
  job_title text DEFAULT '',
  personalization_level smallint DEFAULT 1 CHECK (personalization_level IN (1, 2, 3)),
  email_type text NOT NULL DEFAULT 'introduction' CHECK (email_type IN ('introduction','follow_up','case_study','re_engagement','demo_request','value_reinforcement','final_follow_up','custom')),
  subject text NOT NULL,
  email_body text NOT NULL,
  cta text DEFAULT '',
  tone text DEFAULT 'professional' CHECK (tone IN ('professional','casual','friendly','formal','enthusiastic')),
  confidence_score smallint DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  quality_score smallint DEFAULT 0 CHECK (quality_score >= 0 AND quality_score <= 100),
  spam_risk text DEFAULT 'low' CHECK (spam_risk IN ('low','medium','high')),
  is_recommended boolean DEFAULT true,
  generation_config jsonb DEFAULT '{}'::jsonb,
  status text DEFAULT 'draft' CHECK (status IN ('draft','approved','sent','archived')),
  sent_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ai_generated_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ai_generated_emails"
  ON ai_generated_emails FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ai_generated_emails"
  ON ai_generated_emails FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own ai_generated_emails"
  ON ai_generated_emails FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own ai_generated_emails"
  ON ai_generated_emails FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_ai_gen_emails_user_id ON ai_generated_emails(user_id);
CREATE INDEX idx_ai_gen_emails_campaign_id ON ai_generated_emails(campaign_id);
CREATE INDEX idx_ai_gen_emails_lead_research_id ON ai_generated_emails(lead_research_id);
CREATE INDEX idx_ai_gen_emails_status ON ai_generated_emails(status);
CREATE INDEX idx_ai_gen_emails_created_at ON ai_generated_emails(created_at DESC);

-- email_personalizations: personalization metadata per generated email
CREATE TABLE IF NOT EXISTS email_personalizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generated_email_id uuid NOT NULL REFERENCES ai_generated_emails(id) ON DELETE CASCADE,
  level smallint NOT NULL CHECK (level IN (1, 2, 3)),
  lead_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  company_data jsonb DEFAULT '{}'::jsonb,
  dynamic_blocks jsonb DEFAULT '[]'::jsonb,
  personalization_score smallint DEFAULT 0 CHECK (personalization_score >= 0 AND personalization_score <= 100),
  confidence_score smallint DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  data_sources text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE email_personalizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email_personalizations"
  ON email_personalizations FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email_personalizations"
  ON email_personalizations FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email_personalizations"
  ON email_personalizations FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own email_personalizations"
  ON email_personalizations FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_email_pers_user_id ON email_personalizations(user_id);
CREATE INDEX idx_email_pers_generated_email_id ON email_personalizations(generated_email_id);

-- subject_variants: AI-generated subject line options with scoring
CREATE TABLE IF NOT EXISTS subject_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generated_email_id uuid REFERENCES ai_generated_emails(id) ON DELETE CASCADE,
  lead_research_id uuid REFERENCES lead_research(id) ON DELETE SET NULL,
  variant_text text NOT NULL,
  variant_type text NOT NULL CHECK (variant_type IN ('curiosity','benefit','question','problem_solution','social_proof')),
  predicted_open_rate numeric DEFAULT 0,
  spam_risk_score numeric DEFAULT 0 CHECK (spam_risk_score >= 0 AND spam_risk_score <= 100),
  confidence_score numeric DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  is_selected boolean DEFAULT false,
  ab_test_id uuid REFERENCES ab_tests(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subject_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subject_variants"
  ON subject_variants FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own subject_variants"
  ON subject_variants FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own subject_variants"
  ON subject_variants FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own subject_variants"
  ON subject_variants FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_subject_variants_user_id ON subject_variants(user_id);
CREATE INDEX idx_subject_variants_generated_email_id ON subject_variants(generated_email_id);
CREATE INDEX idx_subject_variants_type ON subject_variants(variant_type);

-- Triggers
DROP TRIGGER IF EXISTS update_ai_generated_emails_updated_at ON ai_generated_emails;
CREATE TRIGGER update_ai_generated_emails_updated_at
  BEFORE UPDATE ON ai_generated_emails FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
