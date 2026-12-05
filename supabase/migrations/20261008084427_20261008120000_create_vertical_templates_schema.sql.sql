/*
# Phase 10: Vertical-Specific Templates for SMB Onboarding

## Purpose
Enables self-serve onboarding for SMBs (starting with Healthcare/Dental) by
pre-building industry-specific workflows: intake questionnaires, business hours,
appointment durations, message templates, escalation rules, and success metrics.

## New Tables

1. `vertical_templates` — Pre-built industry templates (healthcare-dental, etc.)
   - `id` (uuid PK)
   - `vertical_key` (text, unique identifier e.g. "healthcare-dental")
   - `vertical_name` (text, display name e.g. "Healthcare — Dental Clinics")
   - `description` (text)
   - `intake_questions` (jsonb — array of {id, label, type, required, options})
   - `business_hours` (jsonb — {mon: {open, close}, ...})
   - `appointment_durations` (jsonb — {service_type: minutes})
   - `message_templates` (jsonb — {greeting, ask_reason, propose_slots, confirmation, reminder, follow_up, outreach})
   - `escalation_rules` (jsonb — array of {condition, action, threshold})
   - `success_metrics` (jsonb — {booking_rate, no_show_rate, satisfaction})
   - `is_system` (boolean — true for built-in templates, false for user-customized)
   - `created_at`, `updated_at`

2. `vertical_configs` — Per-user customized config derived from a template
   - `id` (uuid PK)
   - `user_id` (uuid, owner, DEFAULT auth.uid())
   - `template_id` (uuid FK → vertical_templates)
   - `business_name` (text)
   - `business_hours` (jsonb — customized hours)
   - `intake_questions` (jsonb — customized questions)
   - `message_templates` (jsonb — customized templates)
   - `appointment_durations` (jsonb — customized durations)
   - `escalation_rules` (jsonb — customized rules)
   - `staff_members` (jsonb — array of {name, role, phone, email})
   - `provider_config` (jsonb — {twilio, google_calendar, crm} connection status)
   - `health_check_status` (jsonb — {checks: [{name, passed, message}], last_run, all_passed})
   - `status` (text — "draft", "live", "paused")
   - `created_at`, `updated_at`

3. `intake_sessions` — Individual patient/customer intake conversations
   - `id` (uuid PK)
   - `config_id` (uuid FK → vertical_configs)
   - `user_id` (uuid, owner, DEFAULT auth.uid())
   - `patient_name` (text)
   - `patient_phone` (text)
   - `patient_email` (text)
   - `service_type` (text)
   - `insurance_info` (text)
   - `answers` (jsonb — accumulated answers to intake questions)
   - `current_question_index` (int)
   - `proposed_slots` (jsonb — array of proposed appointment slots)
   - `confirmed_slot` (timestamptz)
   - `status` (text — "in_progress", "awaiting_slot_selection", "confirmed", "escalated", "cancelled")
   - `channel` (text — "sms", "chat", "phone")
   - `created_at`, `updated_at`

4. `vertical_outreach_campaigns` — Outreach campaigns for overdue patients
   - `id` (uuid PK)
   - `config_id` (uuid FK → vertical_configs)
   - `user_id` (uuid, owner, DEFAULT auth.uid())
   - `campaign_name` (text)
   - overdue_threshold_months (int — how many months since last visit)
   - `channel` (text — "sms", "email")
   - `total_imported` (int)
   - `total_sent` (int)
   - `total_replied` (int)
   - `total_booked` (int)
   - `total_opted_out` (int)
   - `status` (text — "draft", "active", "completed", "paused")
   - `created_at`, `updated_at`

5. `vertical_outreach_recipients` — Individual patients in an outreach campaign
   - `id` (uuid PK)
   - `campaign_id` (uuid FK → vertical_outreach_campaigns)
   - `user_id` (uuid, owner, DEFAULT auth.uid())
   - `patient_name` (text)
   - `patient_phone` (text)
   - `patient_email` (text)
   - `last_visit_date` (date)
   - `status` (text — "pending", "sent", "replied_positive", "replied_negative", "booked", "opted_out", "failed")
   - `sent_at` (timestamptz)
   - `replied_at` (timestamptz)
   - `booked_appointment_date` (timestamptz)
   - `created_at`, `updated_at`

## Security
- RLS enabled on ALL tables.
- `vertical_templates` (system templates): read access for all authenticated users; write restricted to system (no direct user writes).
- All user-owned tables (`vertical_configs`, `intake_sessions`, `vertical_outreach_campaigns`, `vertical_outreach_recipients`): owner-scoped with `auth.uid() = user_id`.
- Owner columns default to `auth.uid()` so inserts from the client succeed.
- 4 separate policies per table (SELECT, INSERT, UPDATE, DELETE).

## Seed Data
- One system template for "Healthcare — Dental Clinics" with full intake questions,
  business hours, appointment durations, message templates, escalation rules,
  and success metrics.
*/

-- ============================================
-- 1. vertical_templates
-- ============================================
CREATE TABLE IF NOT EXISTS vertical_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical_key text UNIQUE NOT NULL,
  vertical_name text NOT NULL,
  description text DEFAULT '',
  intake_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  appointment_durations jsonb NOT NULL DEFAULT '{}'::jsonb,
  message_templates jsonb NOT NULL DEFAULT '{}'::jsonb,
  escalation_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  success_metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vertical_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vt_select_all" ON vertical_templates;
CREATE POLICY "vt_select_all"
  ON vertical_templates FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "vt_insert_restricted" ON vertical_templates;
CREATE POLICY "vt_insert_restricted"
  ON vertical_templates FOR INSERT
  TO authenticated
  WITH CHECK (false);

DROP POLICY IF EXISTS "vt_update_restricted" ON vertical_templates;
CREATE POLICY "vt_update_restricted"
  ON vertical_templates FOR UPDATE
  TO authenticated
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS "vt_delete_restricted" ON vertical_templates;
CREATE POLICY "vt_delete_restricted"
  ON vertical_templates FOR DELETE
  TO authenticated
  USING (false);

-- ============================================
-- 2. vertical_configs
-- ============================================
CREATE TABLE IF NOT EXISTS vertical_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id uuid REFERENCES vertical_templates(id) ON DELETE SET NULL,
  business_name text NOT NULL DEFAULT '',
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  intake_questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  message_templates jsonb NOT NULL DEFAULT '{}'::jsonb,
  appointment_durations jsonb NOT NULL DEFAULT '{}'::jsonb,
  escalation_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  staff_members jsonb NOT NULL DEFAULT '[]'::jsonb,
  provider_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  health_check_status jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'paused')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vertical_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vc_select_own" ON vertical_configs;
CREATE POLICY "vc_select_own"
  ON vertical_configs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "vc_insert_own" ON vertical_configs;
CREATE POLICY "vc_insert_own"
  ON vertical_configs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "vc_update_own" ON vertical_configs;
CREATE POLICY "vc_update_own"
  ON vertical_configs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "vc_delete_own" ON vertical_configs;
CREATE POLICY "vc_delete_own"
  ON vertical_configs FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_vertical_configs_user_id ON vertical_configs(user_id);

-- ============================================
-- 3. intake_sessions
-- ============================================
CREATE TABLE IF NOT EXISTS intake_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id uuid REFERENCES vertical_configs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_name text DEFAULT '',
  patient_phone text DEFAULT '',
  patient_email text DEFAULT '',
  service_type text DEFAULT '',
  insurance_info text DEFAULT '',
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  current_question_index integer NOT NULL DEFAULT 0,
  proposed_slots jsonb NOT NULL DEFAULT '[]'::jsonb,
  confirmed_slot timestamptz,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'awaiting_slot_selection', 'confirmed', 'escalated', 'cancelled')),
  channel text NOT NULL DEFAULT 'sms' CHECK (channel IN ('sms', 'chat', 'phone')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE intake_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "is_select_own" ON intake_sessions;
CREATE POLICY "is_select_own"
  ON intake_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "is_insert_own" ON intake_sessions;
CREATE POLICY "is_insert_own"
  ON intake_sessions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "is_update_own" ON intake_sessions;
CREATE POLICY "is_update_own"
  ON intake_sessions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "is_delete_own" ON intake_sessions;
CREATE POLICY "is_delete_own"
  ON intake_sessions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_intake_sessions_user_id ON intake_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_intake_sessions_config_id ON intake_sessions(config_id);
CREATE INDEX IF NOT EXISTS idx_intake_sessions_status ON intake_sessions(status);

-- ============================================
-- 4. vertical_outreach_campaigns
-- ============================================
CREATE TABLE IF NOT EXISTS vertical_outreach_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_id uuid REFERENCES vertical_configs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  campaign_name text NOT NULL DEFAULT '',
  overdue_threshold_months integer NOT NULL DEFAULT 6,
  channel text NOT NULL DEFAULT 'sms' CHECK (channel IN ('sms', 'email')),
  total_imported integer NOT NULL DEFAULT 0,
  total_sent integer NOT NULL DEFAULT 0,
  total_replied integer NOT NULL DEFAULT 0,
  total_booked integer NOT NULL DEFAULT 0,
  total_opted_out integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'paused')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vertical_outreach_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "voc_select_own" ON vertical_outreach_campaigns;
CREATE POLICY "voc_select_own"
  ON vertical_outreach_campaigns FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "voc_insert_own" ON vertical_outreach_campaigns;
CREATE POLICY "voc_insert_own"
  ON vertical_outreach_campaigns FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "voc_update_own" ON vertical_outreach_campaigns;
CREATE POLICY "voc_update_own"
  ON vertical_outreach_campaigns FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "voc_delete_own" ON vertical_outreach_campaigns;
CREATE POLICY "voc_delete_own"
  ON vertical_outreach_campaigns FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_vertical_outreach_campaigns_user_id ON vertical_outreach_campaigns(user_id);
CREATE INDEX IF NOT EXISTS idx_vertical_outreach_campaigns_status ON vertical_outreach_campaigns(status);

-- ============================================
-- 5. vertical_outreach_recipients
-- ============================================
CREATE TABLE IF NOT EXISTS vertical_outreach_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid REFERENCES vertical_outreach_campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  patient_name text DEFAULT '',
  patient_phone text DEFAULT '',
  patient_email text DEFAULT '',
  last_visit_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'replied_positive', 'replied_negative', 'booked', 'opted_out', 'failed')),
  sent_at timestamptz,
  replied_at timestamptz,
  booked_appointment_date timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vertical_outreach_recipients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vor_select_own" ON vertical_outreach_recipients;
CREATE POLICY "vor_select_own"
  ON vertical_outreach_recipients FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "vor_insert_own" ON vertical_outreach_recipients;
CREATE POLICY "vor_insert_own"
  ON vertical_outreach_recipients FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "vor_update_own" ON vertical_outreach_recipients;
CREATE POLICY "vor_update_own"
  ON vertical_outreach_recipients FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "vor_delete_own" ON vertical_outreach_recipients;
CREATE POLICY "vor_delete_own"
  ON vertical_outreach_recipients FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_vertical_outreach_recipients_user_id ON vertical_outreach_recipients(user_id);
CREATE INDEX IF NOT EXISTS idx_vertical_outreach_recipients_campaign_id ON vertical_outreach_recipients(campaign_id);
CREATE INDEX IF NOT EXISTS idx_vertical_outreach_recipients_status ON vertical_outreach_recipients(status);

-- ============================================
-- Seed: Healthcare — Dental Clinics system template
-- ============================================
INSERT INTO vertical_templates (vertical_key, vertical_name, description, intake_questions, business_hours, appointment_durations, message_templates, escalation_rules, success_metrics, is_system)
VALUES (
  'healthcare-dental',
  'Healthcare — Dental Clinics',
  'Pre-built workflow for dental clinics: patient intake, appointment booking, reminders, and overdue patient outreach.',
  -- intake_questions
  '[
    {"id": "name", "label": "May I have your full name?", "type": "text", "required": true},
    {"id": "phone", "label": "What is the best phone number to reach you?", "type": "text", "required": true},
    {"id": "email", "label": "And your email address?", "type": "text", "required": false},
    {"id": "service_type", "label": "What type of appointment do you need?", "type": "choice", "required": true, "options": ["Cleaning", "Checkup", "Filling", "Root Canal", "Extraction", "Whitening", "Emergency", "Other"]},
    {"id": "insurance", "label": "Do you have dental insurance?", "type": "choice", "required": true, "options": ["Yes", "No"]},
    {"id": "insurance_provider", "label": "Who is your insurance provider?", "type": "text", "required": false},
    {"id": "preferred_days", "label": "What days work best for you?", "type": "choice", "required": false, "options": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]},
    {"id": "preferred_time", "label": "Morning or afternoon preference?", "type": "choice", "required": false, "options": ["Morning", "Afternoon", "Either"]}
  ]'::jsonb,
  -- business_hours
  '{"mon": {"open": "08:00", "close": "17:00"}, "tue": {"open": "08:00", "close": "17:00"}, "wed": {"open": "08:00", "close": "17:00"}, "thu": {"open": "08:00", "close": "17:00"}, "fri": {"open": "08:00", "close": "15:00"}, "sat": {"open": "09:00", "close": "13:00"}, "sun": {"open": null, "close": null}}'::jsonb,
  -- appointment_durations
  '{"Cleaning": 45, "Checkup": 30, "Filling": 60, "Root Canal": 90, "Extraction": 60, "Whitening": 75, "Emergency": 45, "Other": 30}'::jsonb,
  -- message_templates
  '{
    "greeting": "Hello! Welcome to {{business_name}}. I am your virtual assistant. I can help you schedule an appointment in just a minute.",
    "ask_reason": "What brings you in today? Are you due for a cleaning, experiencing any pain, or looking for a specific treatment?",
    "propose_slots": "Great, {{patient_name}}! I have the following openings for {{service_type}}: {{slots}}. Which works best for you?",
    "confirmation": "You are all set, {{patient_name}}! Your {{service_type}} appointment is confirmed for {{confirmed_slot}} at {{business_name}}. We will send you a reminder 24 hours before. If you need to reschedule, just reply to this message.",
    "reminder": "Hi {{patient_name}}, this is a friendly reminder about your {{service_type}} appointment tomorrow at {{appointment_time}} at {{business_name}}. Reply C to confirm or R to reschedule.",
    "follow_up": "Hi {{patient_name}}, thank you for visiting {{business_name}}! How was your experience? Reply with any feedback or questions.",
    "outreach": "Hi {{patient_name}}, it has been {{months_since_visit}} months since your last dental visit at {{business_name}}. Regular checkups keep your smile healthy! Would you like to schedule an appointment? Reply YES to book or STOP to opt out."
  }'::jsonb,
  -- escalation_rules
  '[
    {"condition": "emergency_keyword", "action": "route_to_staff", "threshold": "immediate", "description": "If patient mentions emergency, pain, or urgent, route immediately to staff"},
    {"condition": "no_response_after_slots", "action": "wait_and_retry", "threshold": "24 hours", "description": "If patient does not select a slot within 24 hours, send a follow-up"},
    {"condition": "max_questions_exceeded", "action": "route_to_staff", "threshold": "8 questions", "description": "If intake exceeds 8 questions, escalate to human staff"},
    {"condition": "insurance_complication", "action": "route_to_staff", "threshold": "complex_plan", "description": "If insurance provider is not in accepted list, route to billing staff"}
  ]'::jsonb,
  -- success_metrics
  '{"booking_rate": {"target": 70, "unit": "percent", "description": "Percentage of intake sessions that result in a confirmed booking"}, "no_show_rate": {"target": 10, "unit": "percent", "description": "Percentage of confirmed appointments where patient does not show"}, "satisfaction": {"target": 4.5, "unit": "rating_5", "description": "Average patient satisfaction rating out of 5"}}'::jsonb,
  true
)
ON CONFLICT (vertical_key) DO NOTHING;