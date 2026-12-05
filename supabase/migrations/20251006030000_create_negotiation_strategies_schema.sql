/*
  # Create Negotiation Strategies Schema

  1. New Tables
    - `negotiation_strategies`
      - `id` (uuid, primary key)
      - `deal_id` (uuid) - Reference to the deal
      - `strategy_type` (text) - Type of strategy (price-optimization, urgency-creation, value-reinforcement)
      - `strategy_data` (jsonb) - Strategy configuration data
      - `status` (text) - Status (active, completed, cancelled)
      - `confidence_score` (numeric) - AI confidence score
      - `applied_at` (timestamptz) - When strategy was applied
      - `result_data` (jsonb) - Results and outcomes
      - `user_id` (uuid) - User who applied the strategy
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `negotiation_strategies` table
    - Add policies for authenticated users to manage strategies
*/

CREATE TABLE IF NOT EXISTS negotiation_strategies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid,
  strategy_type text NOT NULL CHECK (strategy_type IN ('price-optimization', 'urgency-creation', 'value-reinforcement')),
  strategy_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
  confidence_score numeric DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  applied_at timestamptz DEFAULT now(),
  result_data jsonb DEFAULT '{}'::jsonb,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE negotiation_strategies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own strategies"
  ON negotiation_strategies
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own strategies"
  ON negotiation_strategies
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own strategies"
  ON negotiation_strategies
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own strategies"
  ON negotiation_strategies
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_negotiation_strategies_user_id ON negotiation_strategies(user_id);
CREATE INDEX IF NOT EXISTS idx_negotiation_strategies_deal_id ON negotiation_strategies(deal_id);
CREATE INDEX IF NOT EXISTS idx_negotiation_strategies_strategy_type ON negotiation_strategies(strategy_type);
CREATE INDEX IF NOT EXISTS idx_negotiation_strategies_status ON negotiation_strategies(status);
