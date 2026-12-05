/*
  # Sprint 5: Complete leads table and dashboard analytics views
*/

-- Extend leads table with full fields
ALTER TABLE leads ADD COLUMN IF NOT EXISTS first_name text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS last_name text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS email text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS phone text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS company text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS job_title text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS industry text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS company_size text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS location text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS website text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS engagement integer DEFAULT 0;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS deal_probability numeric DEFAULT 0;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS enriched boolean DEFAULT false;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS ai_engaged boolean DEFAULT false;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS last_activity text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS next_action text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS pain_points text[] DEFAULT '{}';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS annual_revenue text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS linkedin_url text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS notes text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS crm_id text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS crm_type text DEFAULT '';
ALTER TABLE leads ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Add RLS policies that may be missing
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'leads' AND policyname = 'select_own_leads'
  ) THEN
    CREATE POLICY "select_own_leads" ON leads FOR SELECT TO authenticated USING (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'leads' AND policyname = 'insert_own_leads'
  ) THEN
    CREATE POLICY "insert_own_leads" ON leads FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'leads' AND policyname = 'update_own_leads'
  ) THEN
    CREATE POLICY "update_own_leads" ON leads FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'leads' AND policyname = 'delete_own_leads'
  ) THEN
    CREATE POLICY "delete_own_leads" ON leads FOR DELETE TO authenticated USING (auth.uid() = user_id);
  END IF;
END $$;

-- Indexes for leads
CREATE INDEX IF NOT EXISTS idx_leads_user_id ON leads(user_id);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_score ON leads(score DESC);
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);

-- Updated_at trigger
DROP TRIGGER IF EXISTS update_leads_updated_at ON leads;
CREATE TRIGGER update_leads_updated_at
  BEFORE UPDATE ON leads FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Analytics view: dashboard KPIs aggregated per user
CREATE OR REPLACE VIEW dashboard_kpis AS
SELECT
  l.user_id,
  COUNT(DISTINCT l.id) AS total_leads,
  COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'hot') AS hot_leads,
  COALESCE(AVG(l.score), 0) AS avg_lead_score,
  COUNT(DISTINCT d.id) AS total_deals,
  COALESCE(SUM(d.deal_value), 0) AS total_pipeline,
  COUNT(DISTINCT d.id) FILTER (WHERE d.stage = 'Closed Won') AS closed_won,
  COALESCE(SUM(d.deal_value) FILTER (WHERE d.stage = 'Closed Won'), 0) AS revenue_closed,
  COALESCE(AVG(CASE WHEN d.stage = 'Closed Won' THEN 1.0 ELSE 0 END) * 100, 0) AS conversion_rate,
  COUNT(DISTINCT es.id) FILTER (WHERE es.status = 'sent') AS emails_sent,
  COALESCE(AVG(c.open_rate), 0) AS avg_open_rate,
  COALESCE(AVG(c.reply_rate), 0) AS avg_reply_rate
FROM leads l
LEFT JOIN deals d ON d.user_id = l.user_id
LEFT JOIN email_sends es ON es.user_id = l.user_id
LEFT JOIN campaigns c ON c.user_id = l.user_id AND c.sent > 0
GROUP BY l.user_id;

-- Lead scoring history tracking
CREATE TABLE IF NOT EXISTS lead_score_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  score integer NOT NULL,
  previous_score integer DEFAULT 0,
  score_delta integer GENERATED ALWAYS AS (score - previous_score) STORED,
  model_version text DEFAULT 'v1',
  features jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE lead_score_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_own_score_history" ON lead_score_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_score_history" ON lead_score_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_score_history_lead_id ON lead_score_history(lead_id);
CREATE INDEX IF NOT EXISTS idx_score_history_created_at ON lead_score_history(created_at DESC);
