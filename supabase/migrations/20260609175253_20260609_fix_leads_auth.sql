-- Fix leads authentication: auto-set user_id from auth context
-- Add trigger to auto-populate user_id on insert if missing

-- Create function to auto-set user_id
CREATE OR REPLACE FUNCTION set_user_id_on_lead_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- If user_id is null or empty, set it from auth context
  IF NEW.user_id IS NULL OR NEW.user_id = '' THEN
    NEW.user_id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if any
DROP TRIGGER IF EXISTS trigger_set_user_id_leads ON leads;

-- Create trigger before insert
CREATE TRIGGER trigger_set_user_id_leads
  BEFORE INSERT ON leads
  FOR EACH ROW
  EXECUTE FUNCTION set_user_id_on_lead_insert();

-- Add policy for service role (admin bypass)
CREATE POLICY "service_role_can_manage_leads" ON leads
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Force RLS for all roles (including table owner)
ALTER TABLE leads FORCE ROW LEVEL SECURITY;