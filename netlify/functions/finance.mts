// GET /api/finance — latest exchange rates with 30-day and 12-month changes, 30-day volatility, and monthly commodity prices.
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { SERIES } from "../lib/commodities.mts";

export default async () => {
  const db = getDatabase();
  try {
    const [{ d }] = await db.sql<{ d: string | null }>`SELECT to_char(max(rate_date),'YYYY-MM-DD') AS d FROM fx_rates`;
    const fx: Record<string, { r: number; c30: number | null; c1y: number | null; vol: number | null }> = {};
    if (d) {
      const rows = await db.sql<{ code: string; r: number; r30: number | null; r365: number | null; vol: number | null }>`
        WITH latest AS (SELECT code, per_usd AS r FROM fx_rates WHERE rate_date = ${d}::date),
        ago30 AS (SELECT DISTINCT ON (code) code, per_usd FROM fx_rates WHERE rate_date <= ${d}::date - 30 ORDER BY code, rate_date DESC),
        ago365 AS (SELECT DISTINCT ON (code) code, per_usd FROM fx_rates WHERE rate_date <= ${d}::date - 365 ORDER BY code, rate_date DESC),
        rets AS (
          SELECT code, ln(per_usd / lag(per_usd) OVER (PARTITION BY code ORDER BY rate_date)) AS lr
          FROM fx_rates WHERE rate_date > ${d}::date - 31),
        vol AS (SELECT code, stddev_pop(lr) * sqrt(365) * 100 AS vol, count(lr) AS n FROM rets GROUP BY code)
        SELECT l.code, l.r, a.per_usd AS r30, y.per_usd AS r365, CASE WHEN v.n >= 10 THEN v.vol END AS vol
        FROM latest l LEFT JOIN ago30 a USING (code) LEFT JOIN ago365 y USING (code) LEFT JOIN vol v USING (code)`;
      for (const x of rows) fx[x.code] = {
        r: x.r,
        c30: x.r30 ? 100 * (x.r30 / x.r - 1) : null,     // + means the currency gained value against the US$
        c1y: x.r365 ? 100 * (x.r365 / x.r - 1) : null,
        vol: x.vol,
      };
    }
    const com = await db.sql<{ series: string; m: string; price: number; fetched_at: string }>`
      SELECT series, to_char(month,'YYYY-MM') AS m, price, fetched_at FROM commodity_prices WHERE month > now() - interval '26 months' ORDER BY series, month`;
    const items: Record<string, { l: string; u: string; hs: string[]; s: [string, number][] }> = {};
    let updated = 0;
    for (const c of com) {
      const meta = SERIES[c.series]; if (!meta) continue;
      (items[c.series] ??= { l: meta.l, u: meta.u, hs: meta.hs, s: [] }).s.push([c.m, c.price]);
      updated = Math.max(updated, new Date(c.fetched_at).getTime());
    }
    return Response.json({
      fx: d ? { date: d, base: "USD", fx } : null,
      commodities: { updated: updated ? new Date(updated).toISOString().slice(0, 10) : null, source: "IMF Primary Commodity Prices via FRED", items },
      disclaimer: "Information only, not investment advice.",
    }, { headers: { "cache-control": "public, max-age=900" } });
  } catch (e) {
    return Response.json({ error: String((e as Error).message ?? e) }, { status: 500 });
  }
};

export const config: Config = { path: "/api/finance", method: "GET" };
