// GET /api/product/origin?hs=180500&origin=GHA
// Where an exporting country already sells a product (its reported exports by destination).
import type { Config } from "@netlify/functions";
import { ctFetch, storeRows, cached, json, candidateYears, HS_RE, ISO_RE, isoToCt, mode, logUsage } from "../lib/comtrade.mts";
import { who, internal } from "../lib/auth.mts";

export default async (req: Request) => {
  const u = new URL(req.url);
  const hs = u.searchParams.get("hs") ?? "", origin = (u.searchParams.get("origin") ?? "").toUpperCase();
  if (!HS_RE.test(hs) || !ISO_RE.test(origin)) return json({ error: "Give hs (2–6 digits) and origin (ISO3)." }, 400, 0);
  const code = isoToCt(origin);
  if (!code) return json({ error: "Unknown origin." }, 400, 0);
  try {
    const r = await cached(`origin:${hs}:${origin}`, async () => {
      for (const y of candidateYears()) {
        const rows = await ctFetch({ reporterCode: code, period: y, cmdCode: hs, flowCode: "X" });
        const world = rows.find(x => x.partner === "WLD");
        const dest = rows.filter(x => x.partner !== "WLD" && x.value && x.value > 0);
        if (!dest.length && !world) continue;
        await storeRows(hs, rows);
        const total = world?.value ?? dest.reduce((s, x) => s + (x.value ?? 0), 0);
        return {
          hs, origin, year: y, total, source: `UN Comtrade (${mode()})`,
          destinations: dest.sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, 40)
            .map(x => ({ iso3: x.partner, value: x.value, kg: x.kg, uv: x.kg ? (x.value as number) / x.kg : null, share: total ? 100 * (x.value as number) / total : null })),
        };
      }
      return { hs, origin, year: null, total: null, destinations: [], source: `UN Comtrade (${mode()})`, note: "This country has not reported recent exports of this product." };
    });
    if (!internal(req)) logUsage("origin", { hs, origin, ...who(req) });
    return json({ ...r.payload, cached: r.cached, fetched_at: r.fetched_at });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 502, 0);
  }
};

export const config: Config = { path: "/api/product/origin", method: "GET" };
