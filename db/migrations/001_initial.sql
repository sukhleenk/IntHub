-- run this in Supabase SQL editor before starting the app

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- integrations
CREATE TABLE IF NOT EXISTS integrations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('weather', 'finance', 'crm')),
  config      JSONB NOT NULL DEFAULT '{}',
  enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  last_sync   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- sync_jobs
CREATE TABLE IF NOT EXISTS sync_jobs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id  UUID REFERENCES integrations(id) ON DELETE CASCADE,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'running', 'success', 'failed')),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  records_synced  INTEGER NOT NULL DEFAULT 0,
  error_message   TEXT
);

CREATE INDEX IF NOT EXISTS idx_sync_jobs_integration_id ON sync_jobs(integration_id);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_status ON sync_jobs(status);
CREATE INDEX IF NOT EXISTS idx_sync_jobs_started_at ON sync_jobs(started_at DESC);

-- data_records
CREATE TABLE IF NOT EXISTS data_records (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_id   UUID REFERENCES integrations(id) ON DELETE CASCADE,
  source_type      TEXT NOT NULL CHECK (source_type IN ('weather', 'finance', 'crm')),
  raw_data         JSONB NOT NULL,
  normalized_data  JSONB NOT NULL,
  fetched_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_data_records_integration_id ON data_records(integration_id);
CREATE INDEX IF NOT EXISTS idx_data_records_source_type ON data_records(source_type);
CREATE INDEX IF NOT EXISTS idx_data_records_fetched_at ON data_records(fetched_at DESC);

-- logs
CREATE TABLE IF NOT EXISTS logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  level       TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error', 'debug')),
  message     TEXT NOT NULL,
  metadata    JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_level ON logs(level);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON logs(created_at DESC);

-- RLS: backend uses service role (bypasses these), frontend uses anon key (hits these)
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated read integrations"  ON integrations  FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write integrations" ON integrations  FOR ALL    TO authenticated USING (true);
CREATE POLICY "authenticated read sync_jobs"     ON sync_jobs     FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write sync_jobs"    ON sync_jobs     FOR ALL    TO authenticated USING (true);
CREATE POLICY "authenticated read data_records"  ON data_records  FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write data_records" ON data_records  FOR ALL    TO authenticated USING (true);
CREATE POLICY "authenticated read logs"          ON logs          FOR SELECT TO authenticated USING (true);
CREATE POLICY "authenticated write logs"         ON logs          FOR ALL    TO authenticated USING (true);

-- demo data
INSERT INTO integrations (name, type, config, enabled) VALUES
  ('Global Weather Monitor', 'weather', '{"cities": "New York,London,Tokyo,Sydney,Berlin"}', true),
  ('Stock Market Tracker',   'finance', '{"symbols": "AAPL,GOOGL,MSFT,TSLA"}',               true),
  ('Mock CRM Contacts',      'crm',     '{}',                                                  true)
ON CONFLICT DO NOTHING;
