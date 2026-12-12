-- Organisations (partner accounts), members, API keys and usage attribution
CREATE TABLE IF NOT EXISTS orgs (
  id            SERIAL PRIMARY KEY,
  slug          TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL,
  plan          TEXT NOT NULL DEFAULT 'pilot',
  access_hash   TEXT NOT NULL,
  api_key_hash  TEXT,
  brand         JSONB NOT NULL DEFAULT '{}'::jsonb,
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS members (
  id          SERIAL PRIMARY KEY,
  org_id      INT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  name        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, email)
);
ALTER TABLE usage_log ADD COLUMN IF NOT EXISTS org_id INT;
ALTER TABLE usage_log ADD COLUMN IF NOT EXISTS member_id INT;
ALTER TABLE usage_log ADD COLUMN IF NOT EXISTS detail TEXT;
CREATE INDEX IF NOT EXISTS usage_log_org ON usage_log (org_id, created_at);
