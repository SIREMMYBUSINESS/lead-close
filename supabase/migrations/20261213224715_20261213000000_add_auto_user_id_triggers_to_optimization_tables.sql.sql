/*
# Add auto user_id triggers to optimization tables

1. Purpose
- The outreach page is being rewired to save reply analyses, conversion predictions,
  send-time predictions, and optimization history directly to the database instead of
  calling the offline AI server.
- These tables require a user_id, but the frontend insert will omit it. This migration
  reuses the existing `auto_set_user_id()` trigger function (created in an earlier
  migration) so the owner is filled in automatically from the signed-in user.

2. Modified tables
- `reply_analysis`: BEFORE INSERT trigger now auto-populates user_id with auth.uid()
  when the client omits it.
- `conversion_predictions`: same auto-populate trigger.
- `send_time_predictions`: same auto-populate trigger.
- `optimization_history`: same auto-populate trigger.

3. Security
- No policy changes. Row Level Security stays enabled with the existing
  authenticated-user ownership policies on each table.
- The triggers only fill the owner column; they cannot grant access to other users' rows.

4. Notes
- Idempotent: triggers are dropped and recreated if they already exist.
- Wraps each CREATE TRIGGER in an exception-safe block so a failure on one table
  does not block the others.
*/

DO $$
DECLARE
    tbl text;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'reply_analysis', 'conversion_predictions', 'send_time_predictions', 'optimization_history'
    ]
    LOOP
        BEGIN
            EXECUTE format('DROP TRIGGER IF EXISTS trigger_auto_user_id_%s ON %I', tbl, tbl);
            EXECUTE format('CREATE TRIGGER trigger_auto_user_id_%s BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION auto_set_user_id()', tbl, tbl);
        EXCEPTION WHEN OTHERS THEN NULL;
        END;
    END LOOP;
END $$;
