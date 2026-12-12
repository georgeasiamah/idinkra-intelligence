// GET /api/product/importers?hs=180500
// Worldwide importers of one HS product: latest value, weight, unit value and growth since a baseline year.
import type { Config } from "@netlify/functions";
import { ctFetch, storeRows, cached, json, candidateYears, HS_RE, mode, logUsage } from "../lib/comtrade.mts";
import { who, internal } from "../lib/auth.mts";

type Out = { iso3: string; year: number; value: number; kg: number | null; uv: number | null; base_year: number | null; base_value: number | null; cagr: number | null };

export default async (req: Request) => {
  const hs = new URL(req.url).searchParams.get("hs") ?? "";
  if (!HS_RE.test(hs)) return json({ error: "Give an HS code of 2, 4 or 6 digits." }, 400, 0);
  try {
    const years = candidateYears();               // e.g. [2025, 2024, 2023]
    const baseYear = years[1] - 5;                 // five years before the main reference year
    const r = await cached(`importers:${hs}`, async () => {
      const latest = new Map<string, Out>();
      const all: Awaited<ReturnType<typeof ctFetch>> = [];
      for (const y of years) {
        const rows = await ctFetch({ period: y, partnerCode: 0, cmdCode: hs, flowCode: "M" });
        all.push(...rows);
        for (const row of rows) {
          if (row.value == null || row.reporter === "WLD") continue;
          if (!latest.has(row.reporter)) latest.set(row.reporter, { iso3: row.reporter, year: row.year, value: row.value, kg: row.kg, uv: row.kg ? row.value / row.kg : null, base_year: null, base_value: null, cagr: null });
        }
      }
      const base = await ctFetch({ period: baseYear, partnerCode: 0, cmdCode: hs, flowCode: "M" });
      all.push(...base);
      for (const b of base) {
        const o = latest.get(b.reporter);
        if (o && b.value && b.value > 0 && o.year > baseYear) {
          o.base_year = baseYear; o.base_value = b.value;
          o.cagr = 100 * (Math.pow(o.value / b.value, 1 / (o.year - baseYear)) - 1);
        }
      }
      await storeRows(hs, all);
      const rows = [...latest.values()].sort((a, b) => b.value - a.value);
      return { hs, rows, total: rows.reduce((s, x) => s + x.value, 0), years, base_year: baseYear, source: `UN Comtrade (${mode()})` };
    });
    if (!internal(req)) logUsage("importers", { hs, ...who(req) });
    return json({ ...r.payload, cached: r.cached, fetched_at: r.fetched_at });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 502, 0);
  }
};

export const config: Config = { path: "/api/product/importers", method: "GET" };
