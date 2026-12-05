/*
  # Fix Security Issues

  1. Fix update_updated_at_column search_path mutability
     - Replace function with SECURITY DEFINER and explicit search_path = pg_catalog

  2. Add user_id to deals and campaigns tables
     - Required for RLS ownership checks via auth.uid()

  3. Replace permissive RLS policies on deals and campaigns
     - Drop all "Enable * for all users" policies that use USING(true)
     - Add proper auth.uid() = user_id policies for each CRUD verb
*/

-- ---------------------------------------------------------------------------
-- 1. Fix function search_path mutability
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Add user_id to deals table
-- ---------------------------------------------------------------------------
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

-- Backfill: assign existing rows to a designated owner or leave NULL for migration
-- (Existing sample data rows will have NULL user_id; new rows must always set it.)

CREATE INDEX IF NOT EXISTS idx_deals_user_id ON public.deals(user_id);

-- ---------------------------------------------------------------------------
-- 3. Add user_id to campaigns table
-- ---------------------------------------------------------------------------
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_campaigns_user_id ON public.campaigns(user_id);

-- ---------------------------------------------------------------------------
-- 4. Drop permissive policies on deals
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Enable read access for all users" ON public.deals;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.deals;
DROP POLICY IF EXISTS "Enable update for all users" ON public.deals;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.deals;

-- Add proper RLS policies for deals
CREATE POLICY "Users can view own deals"
  ON public.deals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own deals"
  ON public.deals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own deals"
  ON public.deals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own deals"
  ON public.deals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow service role full access for webhook/batch operations
CREATE POLICY "Service role full access on deals"
  ON public.deals FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- 5. Drop permissive policies on campaigns
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Enable read access for all users" ON public.campaigns;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.campaigns;
DROP POLICY IF EXISTS "Enable update for all users" ON public.campaigns;
DROP POLICY IF EXISTS "Enable delete for all users" ON public.campaigns;

-- Add proper RLS policies for campaigns
CREATE POLICY "Users can view own campaigns"
  ON public.campaigns FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own campaigns"
  ON public.campaigns FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own campaigns"
  ON public.campaigns FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own campaigns"
  ON public.campaigns FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow service role full access for webhook/batch operations
CREATE POLICY "Service role full access on campaigns"
  ON public.campaigns FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
