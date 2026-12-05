-- Sprint 6: Agent Orchestration Schema
-- Tracks autonomous agent executions and pipeline runs

-- Agent execution runs (master record)
CREATE TABLE IF NOT EXISTS agent_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL,
    pipeline_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'running',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    total_duration_ms INTEGER,
    agent_count INTEGER DEFAULT 0,
    final_output JSONB,
    error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Individual agent execution records
CREATE TABLE IF NOT EXISTS agent_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    execution_id TEXT UNIQUE NOT NULL,
    run_id TEXT REFERENCES agent_runs(run_id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    agent_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    input_data JSONB,
    output_data JSONB,
    error TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agent scheduling configuration
CREATE TABLE IF NOT EXISTS agent_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    agent_name TEXT NOT NULL,
    pipeline_type TEXT NOT NULL,
    schedule_cron TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    last_run_at TIMESTAMPTZ,
    next_run_at TIMESTAMPTZ,
    config JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agent triggers (webhook, event-based)
CREATE TABLE IF NOT EXISTS agent_triggers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    trigger_type TEXT NOT NULL,
    pipeline_type TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    conditions JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_agent_runs_user_id ON agent_runs(user_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_status ON agent_runs(status);
CREATE INDEX IF NOT EXISTS idx_agent_runs_started_at ON agent_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_agent_runs_pipeline_type ON agent_runs(pipeline_type);
CREATE INDEX IF NOT EXISTS idx_agent_executions_run_id ON agent_executions(run_id);
CREATE INDEX IF NOT EXISTS idx_agent_executions_agent_name ON agent_executions(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_schedules_next_run ON agent_schedules(next_run_at) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_agent_triggers_type ON agent_triggers(trigger_type);

-- RLS policies
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_triggers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_agent_runs" ON agent_runs FOR SELECT
    TO authenticated USING (auth.uid()::text = user_id);
CREATE POLICY "insert_own_agent_runs" ON agent_runs FOR INSERT
    TO authenticated WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "update_own_agent_runs" ON agent_runs FOR UPDATE
    TO authenticated USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "select_own_agent_executions" ON agent_executions FOR SELECT
    TO authenticated USING (auth.uid()::text = user_id);
CREATE POLICY "insert_own_agent_executions" ON agent_executions FOR INSERT
    TO authenticated WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "select_own_agent_schedules" ON agent_schedules FOR SELECT
    TO authenticated USING (auth.uid()::text = user_id);
CREATE POLICY "insert_own_agent_schedules" ON agent_schedules FOR INSERT
    TO authenticated WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "update_own_agent_schedules" ON agent_schedules FOR UPDATE
    TO authenticated USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "delete_own_agent_schedules" ON agent_schedules FOR DELETE
    TO authenticated USING (auth.uid()::text = user_id);

CREATE POLICY "select_own_agent_triggers" ON agent_triggers FOR SELECT
    TO authenticated USING (auth.uid()::text = user_id);
CREATE POLICY "insert_own_agent_triggers" ON agent_triggers FOR INSERT
    TO authenticated WITH CHECK (auth.uid()::text = user_id);

-- Updated_at trigger function (reuse if exists)
CREATE OR REPLACE FUNCTION update_agent_runs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER agent_runs_updated_at
    BEFORE UPDATE ON agent_runs
    FOR EACH ROW
    EXECUTE FUNCTION update_agent_runs_updated_at();

CREATE TRIGGER agent_schedules_updated_at
    BEFORE UPDATE ON agent_schedules
    FOR EACH ROW
    EXECUTE FUNCTION update_agent_runs_updated_at();