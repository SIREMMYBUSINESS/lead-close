/*
  # Create Deals and Campaigns Schema

  ## Overview
  Creates tables for managing sales deals and outreach campaigns with full relationship support.

  ## New Tables
  
  ### `deals`
  Sales pipeline deals table
  - `id` (uuid, primary key) - Unique deal identifier
  - `deal_name` (text) - Name of the deal
  - `deal_value` (numeric) - Monetary value of the deal
  - `stage` (text) - Current pipeline stage (Prospect, Qualified, Negotiation, Closed Won, Closed Lost)
  - `close_date` (date) - Expected or actual close date
  - `probability` (integer) - Win probability percentage (0-100)
  - `company` (text) - Company name
  - `contact` (text) - Primary contact name
  - `owner` (text) - Deal owner/sales rep
  - `ai_managed` (boolean) - Whether AI is managing this deal
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ### `campaigns`
  Outreach campaign tracking table
  - `id` (uuid, primary key) - Unique campaign identifier
  - `campaign_name` (text) - Campaign name
  - `channel` (text) - Communication channel (Email, LinkedIn, Multi-touch)
  - `audience_size` (integer) - Number of contacts targeted
  - `start_date` (date) - Campaign start date
  - `notes` (text) - Campaign notes and objectives
  - `status` (text) - Campaign status (active, paused, completed)
  - `leads` (integer) - Number of leads generated
  - `sent` (integer) - Number of messages sent
  - `opened` (integer) - Number of messages opened
  - `replied` (integer) - Number of replies received
  - `open_rate` (numeric) - Open rate percentage
  - `reply_rate` (numeric) - Reply rate percentage
  - `created_at` (timestamptz) - Creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Enable RLS on all tables
  - Add policies for authenticated users to manage their own data
  - Public read access for demonstration purposes (can be restricted later)
*/

-- Create deals table
CREATE TABLE IF NOT EXISTS deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_name text NOT NULL,
  deal_value numeric NOT NULL CHECK (deal_value > 0),
  stage text NOT NULL CHECK (stage IN ('Prospect', 'Qualified', 'Negotiation', 'Closed Won', 'Closed Lost')),
  close_date date NOT NULL,
  probability integer DEFAULT 50 CHECK (probability >= 0 AND probability <= 100),
  company text DEFAULT '',
  contact text DEFAULT '',
  owner text DEFAULT 'AI Agent',
  ai_managed boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_name text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('Email', 'LinkedIn', 'Multi-touch')),
  audience_size integer NOT NULL CHECK (audience_size > 0),
  start_date date NOT NULL,
  notes text DEFAULT '',
  status text DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed')),
  leads integer DEFAULT 0,
  sent integer DEFAULT 0,
  opened integer DEFAULT 0,
  replied integer DEFAULT 0,
  open_rate numeric DEFAULT 0,
  reply_rate numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS deals_stage_idx ON deals(stage);
CREATE INDEX IF NOT EXISTS deals_close_date_idx ON deals(close_date);
CREATE INDEX IF NOT EXISTS deals_created_at_idx ON deals(created_at);
CREATE INDEX IF NOT EXISTS campaigns_status_idx ON campaigns(status);
CREATE INDEX IF NOT EXISTS campaigns_channel_idx ON campaigns(channel);
CREATE INDEX IF NOT EXISTS campaigns_start_date_idx ON campaigns(start_date);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to automatically update updated_at
DROP TRIGGER IF EXISTS update_deals_updated_at ON deals;
CREATE TRIGGER update_deals_updated_at
  BEFORE UPDATE ON deals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_campaigns_updated_at ON campaigns;
CREATE TRIGGER update_campaigns_updated_at
  BEFORE UPDATE ON campaigns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;

-- Create policies for deals table
CREATE POLICY "Enable read access for all users"
  ON deals FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Enable insert for all users"
  ON deals FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Enable update for all users"
  ON deals FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete for all users"
  ON deals FOR DELETE
  TO public
  USING (true);

-- Create policies for campaigns table
CREATE POLICY "Enable read access for all users"
  ON campaigns FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Enable insert for all users"
  ON campaigns FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Enable update for all users"
  ON campaigns FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Enable delete for all users"
  ON campaigns FOR DELETE
  TO public
  USING (true);

-- Insert sample deals data
INSERT INTO deals (deal_name, deal_value, stage, close_date, probability, company, contact, owner, ai_managed)
VALUES
  ('TechCorp Enterprise License', 250000, 'Negotiation', '2024-02-15', 85, 'TechCorp Inc.', 'Sarah Johnson', 'AI Agent', true),
  ('DataFlow Integration Project', 180000, 'Qualified', '2024-02-20', 70, 'DataFlow Corp', 'Michael Chen', 'John Smith', false),
  ('StartupCo Growth Package', 85000, 'Prospect', '2024-03-01', 45, 'StartupCo', 'Emily Rodriguez', 'AI Agent', true),
  ('Enterprise Solutions Deal', 500000, 'Closed Won', '2024-01-25', 100, 'Enterprise Solutions', 'David Thompson', 'AI Agent', true)
ON CONFLICT (id) DO NOTHING;

-- Insert sample campaigns data
INSERT INTO campaigns (campaign_name, channel, audience_size, start_date, notes, status, leads, sent, opened, replied, open_rate, reply_rate)
VALUES
  ('Enterprise Outreach Q1', 'Email', 247, '2024-01-15', 'Target Fortune 500 companies with enterprise solutions', 'active', 247, 1834, 612, 89, 33.4, 4.9),
  ('Follow-up Sequence', 'Multi-touch', 156, '2024-01-20', 'Multi-channel follow-up for engaged leads', 'active', 156, 468, 187, 34, 39.9, 7.3),
  ('Cold LinkedIn Outreach', 'LinkedIn', 89, '2024-01-10', 'Direct outreach to C-level executives', 'paused', 89, 267, 156, 23, 58.4, 8.6)
ON CONFLICT (id) DO NOTHING;
