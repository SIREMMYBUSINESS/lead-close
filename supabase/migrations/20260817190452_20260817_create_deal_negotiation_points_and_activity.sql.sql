/*
# Create deal negotiation points and deal activity tables

## Purpose
The Deal Negotiation page was entirely static mockup data. These two new tables
enable real, per-deal negotiation tracking: specific points being negotiated
(price, terms, implementation, etc.) and a timestamped activity log of every
action taken on a deal (proposals sent, counter-offers, AI strategy applied, etc.).

## New Tables

### 1. deal_negotiation_points
Tracks individual negotiation points (e.g. "Price", "Terms") for each deal.
- id (uuid, PK)
- deal_id (uuid, FK -> deals.id ON DELETE CASCADE)
- user_id (uuid, FK -> auth.users.id, DEFAULT auth.uid())
- point_name (text, not null) — e.g. "Price", "Terms", "Implementation"
- status (text, not null, default 'pending') — 'pending', 'negotiating', 'agreed'
- ai_suggestion (text, nullable) — AI-generated suggestion for this point
- created_at (timestamptz, default now())
- updated_at (timestamptz, default now())

### 2. deal_activity
Timestamped log of every action taken on a deal.
- id (uuid, PK)
- deal_id (uuid, FK -> deals.id ON DELETE CASCADE)
- user_id (uuid, FK -> auth.users.id, DEFAULT auth.uid())
- action (text, not null) — description of the action
- actor (text, not null, default 'AI Agent') — who performed the action
- metadata (jsonb, default '{}') — optional structured data
- created_at (timestamptz, default now())

## Security
- RLS enabled on both tables.
- Owner-scoped CRUD: authenticated users can only access rows where user_id = auth.uid().
- user_id columns default to auth.uid() so inserts that omit user_id succeed.
- 4 policies per table (SELECT, INSERT, UPDATE, DELETE), scoped TO authenticated.
- service_role gets full access via a separate ALL policy.

## Notes
1. Both tables cascade-delete when a deal is deleted, preventing orphaned rows.
2. The deals table already has RLS with the same authenticated owner pattern.
3. No destructive changes to existing tables — purely additive.
*/

-- Deal negotiation points table
CREATE TABLE IF NOT EXISTS deal_negotiation_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  point_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  ai_suggestion text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE deal_negotiation_points ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_negotiation_points" ON deal_negotiation_points;
CREATE POLICY "select_own_negotiation_points"
  ON deal_negotiation_points FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_negotiation_points" ON deal_negotiation_points;
CREATE POLICY "insert_own_negotiation_points"
  ON deal_negotiation_points FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_negotiation_points" ON deal_negotiation_points;
CREATE POLICY "update_own_negotiation_points"
  ON deal_negotiation_points FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_negotiation_points" ON deal_negotiation_points;
CREATE POLICY "delete_own_negotiation_points"
  ON deal_negotiation_points FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "service_role_manage_negotiation_points" ON deal_negotiation_points;
CREATE POLICY "service_role_manage_negotiation_points"
  ON deal_negotiation_points FOR ALL
  TO service_role USING (true) WITH CHECK (true);

-- Deal activity log table
CREATE TABLE IF NOT EXISTS deal_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  actor text NOT NULL DEFAULT 'AI Agent',
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE deal_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_deal_activity" ON deal_activity;
CREATE POLICY "select_own_deal_activity"
  ON deal_activity FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_deal_activity" ON deal_activity;
CREATE POLICY "insert_own_deal_activity"
  ON deal_activity FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_deal_activity" ON deal_activity;
CREATE POLICY "update_own_deal_activity"
  ON deal_activity FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_deal_activity" ON deal_activity;
CREATE POLICY "delete_own_deal_activity"
  ON deal_activity FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "service_role_manage_deal_activity" ON deal_activity;
CREATE POLICY "service_role_manage_deal_activity"
  ON deal_activity FOR ALL
  TO service_role USING (true) WITH CHECK (true);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_deal_negotiation_points_deal_id
  ON deal_negotiation_points(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_activity_deal_id
  ON deal_activity(deal_id);
CREATE INDEX IF NOT EXISTS idx_deal_activity_created_at
  ON deal_activity(created_at DESC);
