// GET /api/indicators — latest World Bank values held in the database (refreshed hourly in rotation).
// GET /api/status     — data freshness and service status.
import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { mode } from "../lib/comtrade.mts";

export default async (req: Request, context: Context) => {
  const db = getDatabase();
  const path = new URL(req.url).pathname;
  try {
    if (path.endsWith("/status")) {
      const [ind] = await db.sql<{ n: number; latest: string | null }>`SELECT count(*)::int AS n, max(fetched_at) AS latest FROM indicators`;
      const [tr] = await db.sql<{ n: number; products: number; latest: string | null }>`SELECT count(*)::int AS n, count(DISTINCT hs)::int AS products, max(fetched_at) AS latest FROM trade_flows`;
      const log = await db.sql`SELECT job, status, rows, ran_at FROM refresh_log ORDER BY ran_at DESC LIMIT 5`;
      return Response.json({
        world_bank: { values: ind.n, last_refresh: ind.latest },
        comtrade: { mode: mode(), rows: tr.n, products: tr.products, last_fetch: tr.latest },
        ai: { active: !!(process.env.ANTHROPIC_BASE_URL || process.env.ANTHROPIC_API_KEY) },
        recent_jobs: log,
      }, { headers: { "cache-control": "public, max-age=60" } });
    }
    const rows = await db.sql<{ iso3: string; code: string; year: number; value: number; fetched_at: string }>`SELECT iso3, code, year, value, fetched_at FROM indicators`;
    const out: Record<string, Record<string, [number, number]>> = {};
    let latest = 0;
    for (const r of rows) {
      (out[r.iso3] ??= {})[r.code] = [r.value, r.year];
      const t = new Date(r.fetched_at).getTime(); if (t > latest) latest = t;
    }
    return Response.json({ updated_at: latest ? new Date(latest).toISOString() : null, rows: out }, { headers: { "cache-control": "public, max-age=600" } });
  } catch (e) {
    return Response.json({ error: String((e as Error).message ?? e) }, { status: 500 });
  }
};

export const config: Config = { path: ["/api/indicators", "/api/status"], method: "GET" };
