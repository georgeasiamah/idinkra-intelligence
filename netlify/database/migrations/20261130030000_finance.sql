-- Daily exchange rates (units of currency per 1 US$) and monthly commodity prices
CREATE TABLE IF NOT EXISTS fx_rates (
  rate_date  DATE NOT NULL,
  code       TEXT NOT NULL,
  per_usd    DOUBLE PRECISION NOT NULL,
  PRIMARY KEY (rate_date, code)
);
CREATE INDEX IF NOT EXISTS fx_rates_code ON fx_rates (code, rate_date);

CREATE TABLE IF NOT EXISTS commodity_prices (
  series     TEXT NOT NULL,
  month      DATE NOT NULL,
  price      DOUBLE PRECISION NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (series, month)
);
