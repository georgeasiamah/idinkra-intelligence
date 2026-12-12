// GET /api/org/usage?days=90 — usage report for the signed-in member's organisation (for reporting to funders and boards).
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { session } from "../lib/auth.mts";

export default async (req: Request) => {
  const s = await session(req).catch(() => null);
  if (!s) return Response.json({ error: "Please sign in with your organisation's access code." }, { status: 401 });
  const days = Math.min(365, Math.max(7, Number(new URL(req.url).searchParams.get("days")) || 90));
  const db = getDatabase(), o = s.org.id;
  const [tot] = await db.sql<any>`SELECT count(*)::int AS events, count(DISTINCT member_id)::int AS active_members FROM usage_log WHERE org_id = ${o} AND created_at > now() - make_interval(days => ${days})`;
  const [mem] = await db.sql<any>`SELECT count(*)::int AS members FROM members WHERE org_id = ${o}`;
  const byKind = await db.sql<any>`SELECT kind, count(*)::int AS n FROM usage_log WHERE org_id = ${o} AND created_at > now() - make_interval(days => ${days}) GROUP BY kind ORDER BY n DESC`;
  const byMonth = await db.sql<any>`SELECT to_char(date_trunc('month', created_at), 'YYYY-MM') AS month, count(*)::int AS n, count(DISTINCT member_id)::int AS users FROM usage_log WHERE org_id = ${o} AND created_at > now() - interval '12 months' GROUP BY 1 ORDER BY 1`;
  const products = await db.sql<any>`SELECT COALESCE(NULLIF(hs,''), lower(product)) AS product, count(*)::int AS n FROM usage_log WHERE org_id = ${o} AND (hs IS NOT NULL OR product IS NOT NULL) AND created_at > now() - make_interval(days => ${days}) GROUP BY 1 ORDER BY n DESC LIMIT 10`;
  const markets = await db.sql<any>`SELECT target, count(*)::int AS n FROM usage_log WHERE org_id = ${o} AND target IS NOT NULL AND target <> '' AND created_at > now() - make_interval(days => ${days}) GROUP BY 1 ORDER BY n DESC LIMIT 10`;
  const team = await db.sql<any>`SELECT m.name, m.email, m.last_seen, count(u.id)::int AS events FROM members m LEFT JOIN usage_log u ON u.member_id = m.id AND u.created_at > now() - make_interval(days => ${days}) WHERE m.org_id = ${o} GROUP BY m.id ORDER BY events DESC LIMIT 50`;
  return Response.json({ org: s.org, days, totals: { ...tot, members: mem.members }, byKind, byMonth, products, markets, team }, { headers: { "cache-control": "no-store" } });
};

export const config: Config = { path: "/api/org/usage", method: "GET" };
