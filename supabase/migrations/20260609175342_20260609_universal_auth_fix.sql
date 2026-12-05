-- Universal authentication fix for all user-owned TABLES only
-- Add service_role bypass and auto user_id triggers

-- Create reusable function to set user_id from auth context
CREATE OR REPLACE FUNCTION auto_set_user_id()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-populate user_id from auth context if not set
  IF NEW.user_id IS NULL OR NEW.user_id = '' THEN
    NEW.user_id = auth.uid();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add triggers to key tables (most commonly used)
DO $$
DECLARE
    tbl text;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'deals', 'campaigns', 'email_templates', 'ai_generated_emails',
        'ab_tests', 'call_sessions', 'negotiation_strategies', 'test_results',
        'email_sends', 'email_sequences', 'lead_research', 'candidate_profiles'
    ]
    LOOP
        BEGIN
            EXECUTE format('DROP TRIGGER IF EXISTS trigger_auto_user_id_%s ON %I', tbl, tbl);
            EXECUTE format('CREATE TRIGGER trigger_auto_user_id_%s BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION auto_set_user_id()', tbl, tbl);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END LOOP;
END $$;

-- Add service_role bypass policies to all user-owned tables (actual tables only)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT DISTINCT c.table_name 
        FROM information_schema.columns c
        JOIN pg_class p ON p.relname = c.table_name
        WHERE c.column_name = 'user_id' 
          AND c.table_schema = 'public'
          AND p.relkind = 'r'  -- Only actual tables, not views
          AND NOT EXISTS (
              SELECT 1 FROM pg_policies pol 
              WHERE pol.tablename = c.table_name 
                AND pol.policyname LIKE 'service_role_%'
          )
    LOOP
        BEGIN
            EXECUTE format(
                'CREATE POLICY "service_role_manage_%I" ON %I FOR ALL TO service_role USING (true) WITH CHECK (true)',
                r.table_name, r.table_name
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END;
    END LOOP;
END $$;

-- Force RLS on all user-owned tables for complete security
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT c.table_name 
        FROM information_schema.columns c
        JOIN pg_class p ON p.relname = c.table_name
        WHERE c.column_name = 'user_id' 
          AND c.table_schema = 'public'
          AND p.relkind = 'r'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', r.table_name);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END LOOP;
END $$;