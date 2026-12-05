/*
  # Create activities table

  1. New Tables
    - `activities`
      - `id` (uuid, primary key)
      - `lead_id` (uuid, foreign key to leads.id)
      - `type` (text, not null)
      - `note` (text)
      - `created_at` (timestamp with timezone, default now())

  2. Security
    - Enable RLS on `activities` table
    - Add policy for users to read activities for their leads
    - Add policy for users to create activities for their leads
    - Add policy for users to update activities for their leads

  3. Foreign Keys
    - `lead_id` references `leads(id)` with CASCADE delete

  4. Indexes
    - Index on lead_id for fast lead-specific queries
    - Index on type for filtering
    - Index on created_at for sorting
    - Composite index on lead_id and created_at for efficient queries
*/

-- Create activities table
CREATE TABLE IF NOT EXISTS activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  type text NOT NULL,
  note text,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

-- Create policies for activities table
CREATE POLICY "Users can read activities for own leads"
  ON activities
  FOR SELECT
  TO authenticated
  USING (
    lead_id IN (
      SELECT id FROM leads WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create activities for own leads"
  ON activities
  FOR INSERT
  TO authenticated
  WITH CHECK (
    lead_id IN (
      SELECT id FROM leads WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update activities for own leads"
  ON activities
  FOR UPDATE
  TO authenticated
  USING (
    lead_id IN (
      SELECT id FROM leads WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    lead_id IN (
      SELECT id FROM leads WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete activities for own leads"
  ON activities
  FOR DELETE
  TO authenticated
  USING (
    lead_id IN (
      SELECT id FROM leads WHERE user_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_activities_lead_id ON activities(lead_id);
CREATE INDEX IF NOT EXISTS idx_activities_type ON activities(type);
CREATE INDEX IF NOT EXISTS idx_activities_created_at ON activities(created_at);
CREATE INDEX IF NOT EXISTS idx_activities_lead_created ON activities(lead_id, created_at);