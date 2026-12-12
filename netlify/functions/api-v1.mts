// Partner data API. Header: x-api-key: <key issued by iDINKRA>
// GET /api/v1/product/importers?hs=180500
// GET /api/v1/product/suppliers?hs=180500&market=NLD
// GET /api/v1/product/origin?hs=180500&origin=GHA
// GET /api/v1/indicators            (latest World Bank values for every country)
// GET /api/v1/finance               (exchange rates, currency risk, commodity prices)
// GET /api/v1/status
import type { Config } from "@netlify/functions";
import { apiOrg } from "../lib/auth.mts";
import { logUsage } from "../lib/comtrade.mts";

const ROUTES: Record<string, string> = {
  "product/importers": "/api/product/importers", "product/suppliers": "/api/product/suppliers", "product/origin": "/api/product/origin",
  indicators: "/api/indicators", finance: "/api/finance", status: "/api/status",
};

export default async (req: Request) => {
  const url = new URL(req.url);
  const org = await apiOrg(req).catch(() => null);
  if (!org) return Response.json({ error: "Missing or invalid API key. Send it in the x-api-key header." }, { status: 401 });
  const res = url.pathname.replace(/^\/api\/v1\//, "").replace(/\/$/, "");
  const target = ROUTES[res];
  if (!target) return Response.json({ error: "Unknown endpoint.", endpoints: Object.keys(ROUTES).map(r => "/api/v1/" + r) }, { status: 404 });
  const q = url.searchParams;
  await logUsage("api:" + res, { org: org.id, hs: q.get("hs")?.slice(0, 6), target: (q.get("market") || "").slice(0, 3) || undefined, origin: (q.get("origin") || "").slice(0, 3) || undefined });
  const inner = await fetch(new URL(target + url.search, url.origin), { headers: { "x-idk-internal": "1" } });
  const body = await inner.text();
  return new Response(body, { status: inner.status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-idinkra-org": org.slug } });
};

export const config: Config = { path: "/api/v1/*", method: "GET", rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] } };
