/*
# Store resume text so uploaded resumes can actually be screened

1. Plain-English explanation
   Today, uploading a resume only saves a small record (filename, size,
   status). The screening engine needs the actual text inside the resume to
   extract skills and experience, but there is nowhere to keep that text.
   This migration adds a place to store it.

2. Modified tables
   - `resume_uploads`: adds an optional `resume_text` column (plain text,
     the contents of the uploaded file). Existing rows keep working; the
     column is simply empty for them. Also adds an index on `resume_id`
     lookups used by candidate profiles (already indexed via foreign key,
     no change made).

3. Security
   - No new tables. Row level security on `resume_uploads` already scopes
     every row to its owner and is unchanged.
   - Explicit SELECT/UPDATE grants re-confirmed for `authenticated`, the
     only role this feature uses.

4. Important notes
   - Idempotent: safe to re-run (uses IF NOT EXISTS).
*/

ALTER TABLE resume_uploads ADD COLUMN IF NOT EXISTS resume_text text;

GRANT SELECT, UPDATE ON resume_uploads TO authenticated;
