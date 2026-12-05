/*
  # Email Automation Schema

  Tables: email_sends, email_events, email_metrics_daily, automation_rules, ab_tests

  Extends existing email_templates and campaigns tables with event-level
  tracking, daily metric aggregation, automation rule engine, and A/B test support.
*/

-- email_sends: individual email dispatch records
CREATE TABLE IF NOT EXISTS email_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  template_id uuid REFERENCES email_templates(id) ON DELETE SET NULL,
  recipient_email text NOT NULL,
  recipient_name text DEFAULT '',
  sender_email text NOT NULL,
  subject text NOT NULL,
  body_html text DEFAULT '',
  body_text text DEFAULT '',
  sg_message_id text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','bounced')),
  sendgrid_response jsonb DEFAULT '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE email_sends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email_sends"
  ON email_sends FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email_sends"
  ON email_sends FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email_sends"
  ON email_sends FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own email_sends"
  ON email_sends FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_email_sends_user_id ON email_sends(user_id);
CREATE INDEX idx_email_sends_campaign_id ON email_sends(campaign_id);
CREATE INDEX idx_email_sends_template_id ON email_sends(template_id);
CREATE INDEX idx_email_sends_status ON email_sends(status);
CREATE INDEX idx_email_sends_sg_message_id ON email_sends(sg_message_id);
CREATE INDEX idx_email_sends_sent_at ON email_sends(sent_at DESC);

-- email_events: SendGrid webhook event log
CREATE TABLE IF NOT EXISTS email_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sg_event_id text DEFAULT '',
  sg_message_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('processed','delivered','open','click','bounce','dropped','spamreport','unsubscribe','deferred')),
  email text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  template_id uuid REFERENCES email_templates(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  url text DEFAULT '',
  user_agent text DEFAULT '',
  ip text DEFAULT '',
  reason text DEFAULT '',
  tls boolean DEFAULT true,
  scope text DEFAULT '',
  raw_event jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE email_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email_events"
  ON email_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email_events"
  ON email_events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email_events"
  ON email_events FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_email_events_user_id ON email_events(user_id);
CREATE INDEX idx_email_events_campaign_id ON email_events(campaign_id);
CREATE INDEX idx_email_events_template_id ON email_events(template_id);
CREATE INDEX idx_email_events_event_type ON email_events(event_type);
CREATE INDEX idx_email_events_sg_message_id ON email_events(sg_message_id);
CREATE INDEX idx_email_events_timestamp ON email_events(timestamp DESC);

-- email_metrics_daily: pre-aggregated daily metrics
CREATE TABLE IF NOT EXISTS email_metrics_daily (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  template_id uuid REFERENCES email_templates(id) ON DELETE SET NULL,
  metric_date date NOT NULL DEFAULT CURRENT_DATE,
  total_sent integer DEFAULT 0,
  total_delivered integer DEFAULT 0,
  total_opened integer DEFAULT 0,
  total_clicked integer DEFAULT 0,
  total_replied integer DEFAULT 0,
  total_bounced integer DEFAULT 0,
  total_dropped integer DEFAULT 0,
  total_spam integer DEFAULT 0,
  total_unsubscribed integer DEFAULT 0,
  delivery_rate numeric DEFAULT 0,
  open_rate numeric DEFAULT 0,
  click_rate numeric DEFAULT 0,
  reply_rate numeric DEFAULT 0,
  bounce_rate numeric DEFAULT 0,
  unsubscribe_rate numeric DEFAULT 0,
  unique_opens integer DEFAULT 0,
  unique_clicks integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, campaign_id, template_id, metric_date)
);

ALTER TABLE email_metrics_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email_metrics_daily"
  ON email_metrics_daily FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email_metrics_daily"
  ON email_metrics_daily FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own email_metrics_daily"
  ON email_metrics_daily FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_email_metrics_daily_user_id ON email_metrics_daily(user_id);
CREATE INDEX idx_email_metrics_daily_campaign_id ON email_metrics_daily(campaign_id);
CREATE INDEX idx_email_metrics_daily_date ON email_metrics_daily(metric_date DESC);

-- automation_rules: trigger-action automation engine
CREATE TABLE IF NOT EXISTS automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text DEFAULT '',
  trigger_type text NOT NULL CHECK (trigger_type IN ('lead_created','lead_score_changed','email_opened','email_clicked','email_replied','deal_stage_changed','time_delay','manual')),
  trigger_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  action_type text NOT NULL CHECK (action_type IN ('send_email','add_to_campaign','update_lead_score','notify_user','create_task','webhook')),
  action_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean DEFAULT true,
  priority integer DEFAULT 0,
  execution_count integer DEFAULT 0,
  last_executed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own automation_rules"
  ON automation_rules FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own automation_rules"
  ON automation_rules FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own automation_rules"
  ON automation_rules FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own automation_rules"
  ON automation_rules FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_automation_rules_user_id ON automation_rules(user_id);
CREATE INDEX idx_automation_rules_trigger_type ON automation_rules(trigger_type);
CREATE INDEX idx_automation_rules_is_active ON automation_rules(is_active);

-- ab_tests: A/B test tracking
CREATE TABLE IF NOT EXISTS ab_tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES campaigns(id) ON DELETE SET NULL,
  name text NOT NULL,
  test_type text NOT NULL CHECK (test_type IN ('subject_line','send_time','personalization','body_content','from_name')),
  status text DEFAULT 'draft' CHECK (status IN ('draft','running','completed','paused')),
  variant_a jsonb NOT NULL DEFAULT '{}'::jsonb,
  variant_b jsonb NOT NULL DEFAULT '{}'::jsonb,
  variant_a_sends integer DEFAULT 0,
  variant_b_sends integer DEFAULT 0,
  variant_a_opens integer DEFAULT 0,
  variant_b_opens integer DEFAULT 0,
  variant_a_clicks integer DEFAULT 0,
  variant_b_clicks integer DEFAULT 0,
  variant_a_replies integer DEFAULT 0,
  variant_b_replies integer DEFAULT 0,
  variant_a_unsubscribes integer DEFAULT 0,
  variant_b_unsubscribes integer DEFAULT 0,
  traffic_split numeric DEFAULT 50.0 CHECK (traffic_split >= 0 AND traffic_split <= 100),
  confidence_level numeric DEFAULT 0,
  winner text DEFAULT '',
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE ab_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ab_tests"
  ON ab_tests FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own ab_tests"
  ON ab_tests FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own ab_tests"
  ON ab_tests FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own ab_tests"
  ON ab_tests FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_ab_tests_user_id ON ab_tests(user_id);
CREATE INDEX idx_ab_tests_campaign_id ON ab_tests(campaign_id);
CREATE INDEX idx_ab_tests_status ON ab_tests(status);

-- email_suppressions: unsubscribe/bounce suppression list
CREATE TABLE IF NOT EXISTS email_suppressions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  reason text NOT NULL CHECK (reason IN ('unsubscribe','bounce','spam_report','manual')),
  source text DEFAULT 'webhook',
  bounce_type text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, email, reason)
);

ALTER TABLE email_suppressions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own email_suppressions"
  ON email_suppressions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own email_suppressions"
  ON email_suppressions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own email_suppressions"
  ON email_suppressions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_email_suppressions_user_id ON email_suppressions(user_id);
CREATE INDEX idx_email_suppressions_email ON email_suppressions(email);

-- Add updated_at trigger for new tables
DROP TRIGGER IF EXISTS update_email_sends_updated_at ON email_sends;
CREATE TRIGGER update_email_sends_updated_at
  BEFORE UPDATE ON email_sends FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_email_metrics_daily_updated_at ON email_metrics_daily;
CREATE TRIGGER update_email_metrics_daily_updated_at
  BEFORE UPDATE ON email_metrics_daily FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_automation_rules_updated_at ON automation_rules;
CREATE TRIGGER update_automation_rules_updated_at
  BEFORE UPDATE ON automation_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ab_tests_updated_at ON ab_tests;
CREATE TRIGGER update_ab_tests_updated_at
  BEFORE UPDATE ON ab_tests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
