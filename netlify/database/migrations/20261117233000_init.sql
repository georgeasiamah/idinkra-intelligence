-- iDINKRA Intelligence core schema
CREATE TABLE IF NOT EXISTS trade_cache (
  cache_key   TEXT PRIMARY KEY,
  payload     JSONB NOT NULL,
  source      TEXT NOT NULL,
  fetched_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trade_flows (
  hs             TEXT NOT NULL,
  year           INT  NOT NULL,
  flow           CHAR(1) NOT NULL,
  reporter_iso3  TEXT NOT NULL,
  partner_iso3   TEXT NOT NULL,
  value_usd      DOUBLE PRECISION,
  net_kg         DOUBLE PRECISION,
  qty            DOUBLE PRECISION,
  qty_unit       TEXT,
  fetched_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (hs, year, flow, reporter_iso3, partner_iso3)
);
CREATE INDEX IF NOT EXISTS trade_flows_lookup ON trade_flows (hs, flow, partner_iso3, year);

CREATE TABLE IF NOT EXISTS indicators (
  iso3        TEXT NOT NULL,
  code        TEXT NOT NULL,
  year        INT,
  value       DOUBLE PRECISION,
  fetched_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (iso3, code)
);

CREATE TABLE IF NOT EXISTS refresh_log (
  id      SERIAL PRIMARY KEY,
  job     TEXT NOT NULL,
  status  TEXT NOT NULL,
  detail  TEXT,
  rows    INT,
  ran_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS usage_log (
  id          SERIAL PRIMARY KEY,
  kind        TEXT NOT NULL,
  product     TEXT,
  hs          TEXT,
  origin      TEXT,
  target      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
