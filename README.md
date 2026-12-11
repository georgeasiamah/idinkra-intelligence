# iDINKRA Intelligence: Global Trade & Market Board

AI-powered economic, trade, market, sustainability and regulatory analytics on a world map.

## What runs where

| Part | Where | Notes |
|---|---|---|
| Board (static page) | `public/` | Map, tabs, rules engine (`rules.js`), country and HS-code data |
| Product trade data | `netlify/functions/product-*.mts` | Live UN Comtrade, cached 14 days in the database |
| World Bank refresh | `netlify/functions/refresh-indicators.mts` | Runs hourly at :07 UTC, refreshing 3 indicators per run (every indicator daily) |
| Exchange rates | `netlify/functions/refresh-fx.mts` | Hourly at :17 UTC: today's rates for 200+ currencies, back-filling 400 days of history |
| Commodity prices | `netlify/functions/refresh-commodities.mts` | Daily at 04:23 UTC: 16 IMF commodity series via FRED |
| Finance API | `netlify/functions/finance.mts` | `/api/finance`: rates, 30-day and 12-month changes, volatility, commodity prices |
| Indicators and status API | `netlify/functions/indicators.mts` | `/api/indicators`, `/api/status` |
| AI analyst | `netlify/functions/ai.mts` | Netlify AI Gateway (Anthropic), rate-limited to 8 requests a minute per visitor |
| Database | `netlify/database/migrations/` | Netlify Database (Postgres): trade flows, cache, indicators, refresh log, usage log |

## API

- `GET /api/product/importers?hs=180500`: who imports a product worldwide (value, kg, US$/kg, growth since the baseline year)
- `GET /api/product/suppliers?hs=180500&market=DEU`: who supplies a market, with shares
- `GET /api/product/origin?hs=180500&origin=GHA`: where an exporting country already sells the product
- `POST /api/ai`: AI market advisor or country brief
- `GET /api/indicators`, `GET /api/status`

## Settings (Netlify → Project configuration → Environment variables)

- `COMTRADE_KEY` (recommended): a free UN Comtrade subscription key from https://comtradedeveloper.un.org. Without it the board uses the public preview API, which is limited to 500 rows per call and is rate-limited.
- `AI_MODEL` (optional): overrides the default `claude-sonnet-5-5`.

## Custom domain

Netlify → idinkra-intelligence → Domain management → Add a domain → `trade.idinkra.com`.

- If idinkra.com uses Netlify DNS, Netlify adds the record for you.
- Otherwise, add a CNAME record at your DNS provider: `trade` → `idinkra-intelligence.netlify.app`.

## Regulatory note

The Finance tab provides market information only. iDINKRA Intelligence does not offer trading, brokerage or investment advice, or hold client money. Doing any of these would need FCA authorisation in the UK and an SEC Ghana licence in Ghana.
