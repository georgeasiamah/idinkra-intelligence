// Scheduled hourly at :17 UTC: stores today's exchange rates and back-fills up to 400 days of history (20 days per run).
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

const url = (d: string) => [
  `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${d}/v1/currencies/usd.min.json`,
  `https://${d}.currency-api.pages.dev/v1/currencies/usd.min.json`,
];

async function getDay(d: string): Promise<{ date: string; usd: Record<string, number> } | null> {
  for (const u of url(d)) {
    try { const r = await fetch(u); if (r.ok) return await r.json(); } catch { /* try fallback */ }
  }
  return null;
}

async function store(db: ReturnType<typeof getDatabase>, day: { date: string; usd: Record<string, number> }) {
  const recs = Object.entries(day.usd).filter(([, v]) => typeof v === "number" && v > 0).map(([code, v]) => ({ d: day.date, code: code.toUpperCase(), v }));
  await db.pool.query(
    `INSERT INTO fx_rates (rate_date, code, per_usd)
     SELECT d::date, code, v FROM jsonb_to_recordset($1::jsonb) AS x(d text, code text, v float8)
     ON CONFLICT (rate_date, code) DO UPDATE SET per_usd = EXCLUDED.per_usd`, [JSON.stringify(recs)]);
  return recs.length;
}

export default async () => {
  const db = getDatabase();
  let rows = 0; const errors: string[] = [];
  const latest = await getDay("latest");
  if (latest) rows += await store(db, latest); else errors.push("latest unavailable");
  // back-fill missing days
  const have = new Set((await db.sql<{ d: string }>`SELECT DISTINCT to_char(rate_date,'YYYY-MM-DD') AS d FROM fx_rates WHERE rate_date > now() - interval '400 days'`).map(r => r.d));
  const missing: string[] = [];
  for (let i = 1; i <= 400 && missing.length < 20; i++) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    if (!have.has(d)) missing.push(d);
  }
  const days = await Promise.all(missing.map(getDay));
  for (const day of days) if (day) rows += await store(db, day);
  await db.sql`INSERT INTO refresh_log (job, status, detail, rows) VALUES ('fx', ${errors.length ? "partial" : "ok"}, ${`backfilled ${days.filter(Boolean).length}/${missing.length}` + (errors.length ? " | " + errors.join("; ") : "")}, ${rows})`;
};

export const config: Config = { schedule: "17 * * * *" };
