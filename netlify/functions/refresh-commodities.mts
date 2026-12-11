// Scheduled daily at 04:23 UTC: monthly commodity prices (IMF Primary Commodity Prices via FRED, no key needed).
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { SERIES } from "../lib/commodities.mts";



async function pull(key: string, id: string) {
  const r = await fetch(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${id}`);
  if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`);
  const lines = (await r.text()).trim().split("\n").slice(1);
  return lines.map(l => l.split(",")).filter(([d, v]) => d && v && v !== "." && !isNaN(Number(v)))
    .slice(-60).map(([d, v]) => ({ series: key, month: d, price: Number(v) }));
}

export default async () => {
  const db = getDatabase();
  const res = await Promise.allSettled(Object.entries(SERIES).map(([k, s]) => pull(k, s.id)));
  let rows = 0; const errs: string[] = [];
  const recs = res.flatMap(r => r.status === "fulfilled" ? r.value : (errs.push(String(r.reason)), []));
  if (recs.length) {
    await db.pool.query(
      `INSERT INTO commodity_prices (series, month, price, fetched_at)
       SELECT series, month::date, price, now() FROM jsonb_to_recordset($1::jsonb) AS x(series text, month text, price float8)
       ON CONFLICT (series, month) DO UPDATE SET price = EXCLUDED.price, fetched_at = now()`, [JSON.stringify(recs)]);
    rows = recs.length;
  }
  await db.sql`INSERT INTO refresh_log (job, status, detail, rows) VALUES ('commodities', ${errs.length ? "partial" : "ok"}, ${errs.join("; ").slice(0, 900)}, ${rows})`;
};

export const config: Config = { schedule: "23 4 * * *" };
