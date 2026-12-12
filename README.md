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
- `AI_FALLBACK_MODEL` (optional): model tried if the main one fails before replying (default `claude-haiku-5-5`).
- `SESSION_SECRET` (required for partner accounts): a random string of at least 24 characters used to sign sign-in cookies. Without it, partner sign-in is hidden.
- `ADMIN_TOKEN` (required for /admin.html): a long password (24+ characters) for creating partner organisations, access codes and API keys.

## Partner accounts, co-branding and API

- Create an organisation at `/admin.html` with the admin token. You get an access code (members sign in with it from the board) and an API key, shown once.
- Co-branded link: `https://intel.idinkra.com/?p=<slug>` shows the partner's title, colour and (with written permission) logo, "powered by iDINKRA Intelligence". Signed-in members always see their organisation's branding.
- Usage report for each organisation: `/account.html` (print to PDF for funders and boards).
- Data API: `/api/v1/*` with the `x-api-key` header; see `/api.html`.
- Deep links: `/?hs=180500&product=cocoa%20powder&origin=GHA` opens the board with a product loaded.
- Usage records older than 24 months are deleted daily (`purge` scheduled function), as stated in the privacy notice.

## Content pages

`methodology.html`, `sources.html`, `insights.html`, `products.html` (Ghana export product profiles), `api.html`, `terms.html`, `privacy.html`, `report.html` (printable market reports). Standards checklists, buyer leads and product profiles live in `public/knowledge.js` (review date at the top).

## Custom domain

Netlify → idinkra-intelligence → Domain management → Add a domain → `trade.idinkra.com`.

- If idinkra.com uses Netlify DNS, Netlify adds the record for you.
- Otherwise, add a CNAME record at your DNS provider: `trade` → `idinkra-intelligence.netlify.app`.

## Regulatory note

The Finance tab provides market information only. iDINKRA Intelligence does not offer trading, brokerage or investment advice, or hold client money. Doing any of these would need FCA authorisation in the UK and an SEC Ghana licence in Ghana.

## Site structure (v2)

- `/` (`index.html`): landing page with product discovery form, audience pathways, headline figures, intelligence areas, board preview, export products, insights, partnerships and research credibility. Old board links with `?hs=`, `?product=`, `?p=` and so on are forwarded to the board.
- `/board` (`board.html`): the full Intelligence Board. Deep-link parameters: `product`, `hs`, `origin`, `region`, `tab` (opp, prod, eco, trade, market, sus, fin, regl), `run=1` (runs the advisor), `p` (partner co-branding), `#signin` (opens partner sign-in).
- `public/assets/`: visual asset pack (photos, product images, insight covers, founder portrait, icons, methodology diagrams, Open Graph image). Photographs other than the founder portrait are AI-generated illustrative images; the site footer says so. `assets/images/homepage/board-preview.webp` is a real screenshot of the board.
