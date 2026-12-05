/*
  # Create User Settings Schema

  1. New Tables
    - `user_settings`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to auth.users)
      - `auto_deal_negotiation` (boolean) - Enable/disable automated deal negotiation
      - `lead_scoring_enabled` (boolean) - Enable/disable AI lead scoring
      - `outreach_personalization_enabled` (boolean) - Enable/disable personalization
      - `follow_up_automation_enabled` (boolean) - Enable/disable follow-up automation
      - `predictive_analytics_enabled` (boolean) - Enable/disable predictive analytics
      - `created_at` (timestamptz) - When settings were created
      - `updated_at` (timestamptz) - When settings were last updated

  2. Security
    - Enable RLS on `user_settings` table
    - Add policy for authenticated users to read/update their own settings
    - Ensure each user can only access their own settings

  3. Important Notes
    - Each user has exactly one settings record
    - Default values provided for all AI features
    - Settings are user-specific and protected by RLS
*/

CREATE TABLE IF NOT EXISTS user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  auto_deal_negotiation boolean DEFAULT false,
  lead_scoring_enabled boolean DEFAULT true,
  outreach_personalization_enabled boolean DEFAULT true,
  follow_up_automation_enabled boolean DEFAULT true,
  predictive_analytics_enabled boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own settings"
  ON user_settings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own settings"
  ON user_settings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can insert own settings"
  ON user_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);
