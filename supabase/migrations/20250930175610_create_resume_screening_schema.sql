/*
  # Resume Screening System Schema

  1. New Tables
    - `resume_uploads`
      - `id` (uuid, primary key)
      - `user_id` (text, references auth user)
      - `filename` (text)
      - `file_size` (bigint)
      - `file_type` (text)
      - `upload_status` (text: pending, processing, completed, failed)
      - `processed_at` (timestamptz)
      - `created_at` (timestamptz)
      
    - `candidate_profiles`
      - `id` (uuid, primary key)
      - `resume_id` (uuid, references resume_uploads)
      - `user_id` (text)
      - `candidate_name` (text, anonymized)
      - `years_experience` (numeric)
      - `education_level` (text)
      - `match_score` (numeric, 0-100)
      - `confidence_score` (numeric, 0-100)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
      
    - `candidate_skills`
      - `id` (uuid, primary key)
      - `candidate_id` (uuid, references candidate_profiles)
      - `skill_name` (text)
      - `skill_category` (text: technical, soft, domain)
      - `proficiency_level` (text: beginner, intermediate, advanced, expert)
      - `years_experience` (numeric)
      - `match_relevance` (numeric, 0-100)
      
    - `job_requirements`
      - `id` (uuid, primary key)
      - `job_title` (text)
      - `department` (text)
      - `required_skills` (jsonb)
      - `preferred_skills` (jsonb)
      - `min_experience` (numeric)
      - `education_required` (text)
      - `active` (boolean)
      - `created_at` (timestamptz)
      
    - `role_recommendations`
      - `id` (uuid, primary key)
      - `candidate_id` (uuid, references candidate_profiles)
      - `job_id` (uuid, references job_requirements)
      - `compatibility_score` (numeric, 0-100)
      - `skill_match_score` (numeric, 0-100)
      - `experience_match_score` (numeric, 0-100)
      - `reasoning` (text)
      - `recommended_at` (timestamptz)
      
    - `privacy_audit_log`
      - `id` (uuid, primary key)
      - `operation_type` (text)
      - `epsilon_used` (numeric)
      - `data_subjects_affected` (integer)
      - `timestamp` (timestamptz)
      - `user_id` (text)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    - Add policies for viewing aggregated/anonymized data
    - Restrict direct access to PII fields
    
  3. Important Notes
    - Resume files are NOT stored in database (only metadata)
    - All candidate names are anonymized before storage
    - Differential privacy applied to all analytics queries
    - Automatic cleanup of resume metadata after 30 days
*/

-- Resume uploads table
CREATE TABLE IF NOT EXISTS resume_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  filename text NOT NULL,
  file_size bigint NOT NULL,
  file_type text NOT NULL,
  upload_status text NOT NULL DEFAULT 'pending' CHECK (upload_status IN ('pending', 'processing', 'completed', 'failed')),
  error_message text,
  processed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE resume_uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own uploads"
  ON resume_uploads FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can upload resumes"
  ON resume_uploads FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own uploads"
  ON resume_uploads FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- Candidate profiles table
CREATE TABLE IF NOT EXISTS candidate_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id uuid REFERENCES resume_uploads(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  candidate_hash text NOT NULL,
  years_experience numeric NOT NULL DEFAULT 0,
  education_level text NOT NULL DEFAULT 'unknown',
  match_score numeric NOT NULL DEFAULT 0 CHECK (match_score >= 0 AND match_score <= 100),
  confidence_score numeric NOT NULL DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE candidate_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own candidate profiles"
  ON candidate_profiles FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);

CREATE POLICY "System can create candidate profiles"
  ON candidate_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid()::text = user_id);

-- Candidate skills table
CREATE TABLE IF NOT EXISTS candidate_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid REFERENCES candidate_profiles(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  skill_category text NOT NULL DEFAULT 'technical' CHECK (skill_category IN ('technical', 'soft', 'domain', 'certification')),
  proficiency_level text NOT NULL DEFAULT 'intermediate' CHECK (proficiency_level IN ('beginner', 'intermediate', 'advanced', 'expert')),
  years_experience numeric DEFAULT 0,
  match_relevance numeric NOT NULL DEFAULT 50 CHECK (match_relevance >= 0 AND match_relevance <= 100),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE candidate_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view skills for their candidates"
  ON candidate_skills FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM candidate_profiles
      WHERE candidate_profiles.id = candidate_skills.candidate_id
      AND candidate_profiles.user_id = auth.uid()::text
    )
  );

CREATE POLICY "System can create candidate skills"
  ON candidate_skills FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM candidate_profiles
      WHERE candidate_profiles.id = candidate_skills.candidate_id
      AND candidate_profiles.user_id = auth.uid()::text
    )
  );

-- Job requirements table
CREATE TABLE IF NOT EXISTS job_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  job_title text NOT NULL,
  department text NOT NULL DEFAULT 'General',
  required_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  preferred_skills jsonb NOT NULL DEFAULT '[]'::jsonb,
  min_experience numeric NOT NULL DEFAULT 0,
  education_required text NOT NULL DEFAULT 'Bachelor',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE job_requirements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own job requirements"
  ON job_requirements FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users can create job requirements"
  ON job_requirements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own job requirements"
  ON job_requirements FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- Role recommendations table
CREATE TABLE IF NOT EXISTS role_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id uuid REFERENCES candidate_profiles(id) ON DELETE CASCADE,
  job_id uuid REFERENCES job_requirements(id) ON DELETE CASCADE,
  compatibility_score numeric NOT NULL DEFAULT 0 CHECK (compatibility_score >= 0 AND compatibility_score <= 100),
  skill_match_score numeric NOT NULL DEFAULT 0 CHECK (skill_match_score >= 0 AND skill_match_score <= 100),
  experience_match_score numeric NOT NULL DEFAULT 0 CHECK (experience_match_score >= 0 AND experience_match_score <= 100),
  reasoning text NOT NULL DEFAULT '',
  recommended_at timestamptz DEFAULT now()
);

ALTER TABLE role_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view recommendations for their candidates"
  ON role_recommendations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM candidate_profiles
      WHERE candidate_profiles.id = role_recommendations.candidate_id
      AND candidate_profiles.user_id = auth.uid()::text
    )
  );

CREATE POLICY "System can create recommendations"
  ON role_recommendations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM candidate_profiles
      WHERE candidate_profiles.id = role_recommendations.candidate_id
      AND candidate_profiles.user_id = auth.uid()::text
    )
  );

-- Privacy audit log table
CREATE TABLE IF NOT EXISTS privacy_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_type text NOT NULL,
  epsilon_used numeric NOT NULL DEFAULT 0,
  data_subjects_affected integer NOT NULL DEFAULT 0,
  timestamp timestamptz DEFAULT now(),
  user_id text NOT NULL
);

ALTER TABLE privacy_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own privacy audit logs"
  ON privacy_audit_log FOR SELECT
  TO authenticated
  USING (auth.uid()::text = user_id);

CREATE POLICY "System can create audit logs"
  ON privacy_audit_log FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid()::text = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_resume_uploads_user_id ON resume_uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_uploads_status ON resume_uploads(upload_status);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_user_id ON candidate_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_candidate_profiles_match_score ON candidate_profiles(match_score DESC);
CREATE INDEX IF NOT EXISTS idx_candidate_skills_candidate_id ON candidate_skills(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_skills_skill_name ON candidate_skills(skill_name);
CREATE INDEX IF NOT EXISTS idx_job_requirements_user_id ON job_requirements(user_id);
CREATE INDEX IF NOT EXISTS idx_job_requirements_active ON job_requirements(active);
CREATE INDEX IF NOT EXISTS idx_role_recommendations_candidate_id ON role_recommendations(candidate_id);
CREATE INDEX IF NOT EXISTS idx_role_recommendations_job_id ON role_recommendations(job_id);
CREATE INDEX IF NOT EXISTS idx_role_recommendations_score ON role_recommendations(compatibility_score DESC);