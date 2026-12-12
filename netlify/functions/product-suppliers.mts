// GET /api/product/suppliers?hs=180500&market=DEU
// Who supplies one market with one product: value, share and unit value by supplier.
import type { Config } from "@netlify/functions";
import { ctFetch, storeRows, cached, json, candidateYears, HS_RE, ISO_RE, isoToCt, mode, logUsage } from "../lib/comtrade.mts";
import { who, internal } from "../lib/auth.mts";

export default async (req: Request) => {
  const u = new URL(req.url);
  const hs = u.searchParams.get("hs") ?? "", market = (u.searchParams.get("market") ?? "").toUpperCase();
  if (!HS_RE.test(hs) || !ISO_RE.test(market)) return json({ error: "Give hs (2–6 digits) and market (ISO3)." }, 400, 0);
  const code = isoToCt(market);
  if (!code) return json({ error: "Unknown market." }, 400, 0);
  try {
    const r = await cached(`suppliers:${hs}:${market}`, async () => {
      for (const y of candidateYears()) {
        const rows = await ctFetch({ reporterCode: code, period: y, cmdCode: hs, flowCode: "M" });
        const world = rows.find(x => x.partner === "WLD");
        const sup = rows.filter(x => x.partner !== "WLD" && x.value && x.value > 0);
        if (!sup.length) continue;
        await storeRows(hs, rows);
        const total = world?.value ?? sup.reduce((s, x) => s + (x.value ?? 0), 0);
        return {
          hs, market, year: y, total, source: `UN Comtrade (${mode()})`,
          suppliers: sup.sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 40)
            .map(x => ({ iso3: x.partner, value: x.value, kg: x.kg, uv: x.kg ? (x.value as number) / x.kg : null, share: total ? 100 * (x.value as number) / total : null })),
        };
      }
      return { hs, market, year: null, total: null, suppliers: [], source: `UN Comtrade (${mode()})`, note: "This market has not reported recent imports of this product." };
    });
    if (!internal(req)) logUsage("suppliers", { hs, target: market, ...who(req) });
    return json({ ...r.payload, cached: r.cached, fetched_at: r.fetched_at });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 502, 0);
  }
};

export const config: Config = { path: "/api/product/suppliers", method: "GET" };
