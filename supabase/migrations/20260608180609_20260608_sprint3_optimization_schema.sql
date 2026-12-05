/*
  # Sprint 3: Autonomous Optimization, AI Experimentation, Revenue Intelligence

  New tables:
  - ab_test_variants: individual variant records for multi-variant experiments
  - reply_analysis: AI-classified reply intent
  - conversion_predictions: lead conversion probability predictions
  - send_time_predictions: AI send-time optimization
  - revenue_attribution: revenue influenced by AI outreach
  - optimization_history: audit trail of AI optimization decisions
*/

-- ab_test_variants: individual variants within an experiment
CREATE TABLE IF NOT EXISTS ab_test_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  test_id uuid NOT NULL REFERENCES ab_tests(id) ON DELETE CASCADE,
  variant_label text NOT NULL DEFAULT 'A',
  variant_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  variant_type text NOT NULL DEFAULT 'subject' CHECK (variant_type IN ('subject','cta','personalization','send_time','email_length','tone','body')),
  sends integer DEFAULT 0,
  opens integer DEFAULT 0,
  clicks integer DEFAULT 0,
  replies integer DEFAULT 0,
  conversions integer DEFAULT 0,
  unsubscribes integer DEFAULT 0,
  open_rate numeric DEFAULT 0,
  reply_rate numeric DEFAULT 0,
  conversion_rate numeric DEFAULT 0,
  is_winner boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ab_test_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ab_test_variants"
  ON ab_test_variants FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ab_test_variants"
  ON ab_test_variants FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own ab_test_variants"
  ON ab_test_variants FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own ab_test_variants"
  ON ab_test_variants FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_ab_variants_user_id ON ab_test_variants(user_id);
CREATE INDEX idx_ab_variants_test_id ON ab_test_variants(test_id);
CREATE INDEX idx_ab_variants_is_winner ON ab_test_variants(is_winner);

-- reply_analysis: AI-classified email reply intent
CREATE TABLE IF NOT EXISTS reply_analysis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email_event_id uuid REFERENCES email_events(id) ON DELETE SET NULL,
  generated_email_id uuid REFERENCES ai_generated_emails(id) ON DELETE SET NULL,
  lead_email text DEFAULT '',
  lead_name text DEFAULT '',
  company text DEFAULT '',
  reply_text text NOT NULL,
  intent text NOT NULL CHECK (intent IN ('interested','not_interested','book_demo','pricing_request','referral','out_of_office','objection','competitor_mention','follow_up_request','other')),
  confidence numeric DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 100),
  recommended_action text DEFAULT '',
  crm_update jsonb DEFAULT '{}'::jsonb,
  opportunity_score smallint DEFAULT 0 CHECK (opportunity_score >= 0 AND opportunity_score <= 100),
  follow_up_template text DEFAULT '',
  sentiment text DEFAULT 'neutral' CHECK (sentiment IN ('positive','neutral','negative','mixed')),
  key_phrases text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE reply_analysis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reply_analysis"
  ON reply_analysis FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own reply_analysis"
  ON reply_analysis FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reply_analysis"
  ON reply_analysis FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own reply_analysis"
  ON reply_analysis FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_reply_analysis_user_id ON reply_analysis(user_id);
CREATE INDEX idx_reply_analysis_intent ON reply_analysis(intent);
CREATE INDEX idx_reply_analysis_created_at ON reply_analysis(created_at DESC);

-- conversion_predictions: lead conversion probability model
CREATE TABLE IF NOT EXISTS conversion_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  lead_email text DEFAULT '',
  lead_name text DEFAULT '',
  company text DEFAULT '',
  industry text DEFAULT '',
  lead_score smallint DEFAULT 0,
  reply_probability numeric DEFAULT 0 CHECK (reply_probability >= 0 AND reply_probability <= 100),
  meeting_probability numeric DEFAULT 0 CHECK (meeting_probability >= 0 AND meeting_probability <= 100),
  close_probability numeric DEFAULT 0 CHECK (close_probability >= 0 AND close_probability <= 100),
  features jsonb DEFAULT '{}'::jsonb,
  model_version text DEFAULT 'v1',
  prediction_confidence numeric DEFAULT 0,
  actual_outcome text DEFAULT '',
  actual_outcome_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE conversion_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own conversion_predictions"
  ON conversion_predictions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own conversion_predictions"
  ON conversion_predictions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own conversion_predictions"
  ON conversion_predictions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own conversion_predictions"
  ON conversion_predictions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_conv_pred_user_id ON conversion_predictions(user_id);
CREATE INDEX idx_conv_pred_lead_id ON conversion_predictions(lead_id);
CREATE INDEX idx_conv_pred_created_at ON conversion_predictions(created_at DESC);

-- send_time_predictions: AI send-time optimization
CREATE TABLE IF NOT EXISTS send_time_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_email text DEFAULT '',
  lead_name text DEFAULT '',
  company text DEFAULT '',
  industry text DEFAULT '',
  company_size text DEFAULT '',
  timezone text DEFAULT 'UTC',
  best_send_time time DEFAULT NULL,
  best_send_day text DEFAULT '',
  confidence numeric DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 100),
  historical_opens integer DEFAULT 0,
  historical_clicks integer DEFAULT 0,
  historical_replies integer DEFAULT 0,
  segment_id text DEFAULT '',
  model_data jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE send_time_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own send_time_predictions"
  ON send_time_predictions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own send_time_predictions"
  ON send_time_predictions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own send_time_predictions"
  ON send_time_predictions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own send_time_predictions"
  ON send_time_predictions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_send_time_user_id ON send_time_predictions(user_id);
CREATE INDEX idx_send_time_industry ON send_time_predictions(industry);

-- revenue_attribution: revenue influenced by AI outreach
CREATE TABLE IF NOT EXISTS revenue_attribution (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  deal_id uuid REFERENCES deals(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  generated_email_id uuid REFERENCES ai_generated_emails(id) ON DELETE SET NULL,
  lead_name text DEFAULT '',
  company text DEFAULT '',
  pipeline_generated numeric DEFAULT 0,
  meetings_booked integer DEFAULT 0,
  revenue_influenced numeric DEFAULT 0,
  ai_conversion_score numeric DEFAULT 0 CHECK (ai_conversion_score >= 0 AND ai_conversion_score <= 100),
  avg_response_time_hours numeric DEFAULT 0,
  outreach_efficiency_score numeric DEFAULT 0 CHECK (outreach_efficiency_score >= 0 AND outreach_efficiency_score <= 100),
  attribution_model text DEFAULT 'first_touch' CHECK (attribution_model IN ('first_touch','last_touch','multi_touch','linear')),
  touch_points jsonb DEFAULT '[]'::jsonb,
  period_start date DEFAULT NULL,
  period_end date DEFAULT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE revenue_attribution ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own revenue_attribution"
  ON revenue_attribution FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own revenue_attribution"
  ON revenue_attribution FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own revenue_attribution"
  ON revenue_attribution FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own revenue_attribution"
  ON revenue_attribution FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_rev_attr_user_id ON revenue_attribution(user_id);
CREATE INDEX idx_rev_attr_deal_id ON revenue_attribution(deal_id);
CREATE INDEX idx_rev_attr_period ON revenue_attribution(period_start, period_end);

-- optimization_history: audit trail of AI optimization decisions
CREATE TABLE IF NOT EXISTS optimization_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  optimization_type text NOT NULL CHECK (optimization_type IN ('ab_test_winner','send_time','personalization_level','tone_adjustment','subject_optimization','follow_up_timing','lead_score_recalibration','template_promotion','segment_retargeting')),
  entity_type text DEFAULT '',
  entity_id text DEFAULT '',
  before_state jsonb DEFAULT '{}'::jsonb,
  after_state jsonb DEFAULT '{}'::jsonb,
  metric_before numeric DEFAULT 0,
  metric_after numeric DEFAULT 0,
  improvement_pct numeric DEFAULT 0,
  confidence numeric DEFAULT 0,
  reasoning text DEFAULT '',
  applied_automatically boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE optimization_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own optimization_history"
  ON optimization_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own optimization_history"
  ON optimization_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_opt_hist_user_id ON optimization_history(user_id);
CREATE INDEX idx_opt_hist_type ON optimization_history(optimization_type);
CREATE INDEX idx_opt_hist_created_at ON optimization_history(created_at DESC);

-- Add multi-variant support columns to existing ab_tests table
ALTER TABLE ab_tests ADD COLUMN IF NOT EXISTS auto_promote boolean DEFAULT true;
ALTER TABLE ab_tests ADD COLUMN IF NOT EXISTS min_sample_size integer DEFAULT 100;
ALTER TABLE ab_tests ADD COLUMN IF NOT EXISTS confidence_threshold numeric DEFAULT 95.0;
ALTER TABLE ab_tests ADD COLUMN IF NOT EXISTS test_metric text DEFAULT 'open_rate' CHECK (test_metric IN ('open_rate','click_rate','reply_rate','conversion_rate'));
ALTER TABLE ab_tests ADD COLUMN IF NOT EXISTS variant_count smallint DEFAULT 2;

-- Updated_at triggers for new tables
DROP TRIGGER IF EXISTS update_ab_test_variants_updated_at ON ab_test_variants;
CREATE TRIGGER update_ab_test_variants_updated_at
  BEFORE UPDATE ON ab_test_variants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
