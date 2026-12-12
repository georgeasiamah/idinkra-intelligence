// UN Comtrade client with database caching.
// Uses the subscription API when COMTRADE_KEY is set, otherwise the public preview API (max 500 rows per call).
import { getDatabase } from "@netlify/database";
import m49 from "./m49.json";

// Comtrade reporter codes that differ from ISO 3166 numeric
const ISO_TO_CT: Record<string, number> = { FRA: 251, NOR: 579, CHE: 757, IND: 699, USA: 842 };
const CT_TO_ISO: Record<number, string> = {};
const NAME: Record<string, string> = {};
for (const [num, iso, name] of m49 as [number, string, string][]) { CT_TO_ISO[num] = iso; NAME[iso] = name; }
for (const [iso, code] of Object.entries(ISO_TO_CT)) CT_TO_ISO[code] = iso;

export const isoToCt = (iso: string) => ISO_TO_CT[iso] ?? (m49 as [number, string, string][]).find(x => x[1] === iso)?.[0];
export const countryName = (iso: string) => NAME[iso] ?? iso;

export const HS_RE = /^\d{2}(\d{2}){0,2}$/;
export const ISO_RE = /^[A-Z]{3}$/;
export const CACHE_DAYS = 14;

export type Row = { reporter: string; partner: string; year: number; flow: string; value: number | null; kg: number | null; qty: number | null; unit: string | null };

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

export function mode() { return Netlify.env.get("COMTRADE_KEY") ? "subscription" : "public-preview"; }

export async function ctFetch(params: Record<string, string | number>): Promise<Row[]> {
  const key = Netlify.env.get("COMTRADE_KEY");
  const base = key ? "https://comtradeapi.un.org/data/v1/get/C/A/HS" : "https://comtradeapi.un.org/public/v1/preview/C/A/HS";
  const q = new URLSearchParams({ customsCode: "C00", motCode: "0", partner2Code: "0", includeDesc: "true", ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  if (key) q.set("maxRecords", "2500");
  const url = `${base}?${q}`;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, { headers: key ? { "Ocp-Apim-Subscription-Key": key } : {} });
    if (res.status === 429 || res.status >= 500) { await sleep(1200 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`Comtrade ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const j: any = await res.json();
    const data: any[] = Array.isArray(j?.data) ? j.data : [];
    return data.map(r => ({
      reporter: r.reporterISO && r.reporterISO.length === 3 ? r.reporterISO : (CT_TO_ISO[r.reporterCode] ?? String(r.reporterCode)),
      partner: r.partnerCode === 0 ? "WLD" : (r.partnerISO && r.partnerISO.length === 3 ? r.partnerISO : (CT_TO_ISO[r.partnerCode] ?? String(r.partnerCode))),
      year: Number(r.refYear ?? r.period),
      flow: r.flowCode,
      value: num(r.primaryValue ?? r.cifvalue ?? r.fobvalue),
      kg: num(r.netWgt),
      qty: num(r.qty),
      unit: r.qtyUnitAbbr ?? null,
    })).filter(r => r.reporter && r.partner && !/^(W00|_X|X\d)/.test(r.reporter));
  }
  throw new Error("Comtrade is busy (rate limited). Try again shortly.");
}
const num = (v: any) => (v === null || v === undefined || v === "" || isNaN(Number(v))) ? null : Number(v);

export async function storeRows(hs: string, rows: Row[]) {
  if (!rows.length) return;
  const db = getDatabase();
  // de-duplicate on the primary key, then bulk upsert in one statement
  const seen = new Map<string, Row>();
  for (const r of rows) seen.set(`${r.year}|${r.flow}|${r.reporter}|${r.partner}`, r);
  const recs = [...seen.values()].map(r => ({ hs, year: r.year, flow: r.flow, reporter_iso3: r.reporter, partner_iso3: r.partner, value_usd: r.value, net_kg: r.kg, qty: r.qty, qty_unit: r.unit }));
  await db.pool.query(
    `INSERT INTO trade_flows (hs, year, flow, reporter_iso3, partner_iso3, value_usd, net_kg, qty, qty_unit, fetched_at)
     SELECT hs, year, flow, reporter_iso3, partner_iso3, value_usd, net_kg, qty, qty_unit, now()
     FROM jsonb_to_recordset($1::jsonb) AS x(hs text, year int, flow text, reporter_iso3 text, partner_iso3 text, value_usd float8, net_kg float8, qty float8, qty_unit text)
     ON CONFLICT (hs, year, flow, reporter_iso3, partner_iso3)
     DO UPDATE SET value_usd=EXCLUDED.value_usd, net_kg=EXCLUDED.net_kg, qty=EXCLUDED.qty, qty_unit=EXCLUDED.qty_unit, fetched_at=now()`,
    [JSON.stringify(recs)]);
}

export async function cached<T>(key: string, build: () => Promise<T>, days = CACHE_DAYS): Promise<{ payload: T; cached: boolean; fetched_at: string }> {
  const db = getDatabase();
  const hit = await db.sql<{ payload: T; fetched_at: string }>`SELECT payload, fetched_at FROM trade_cache WHERE cache_key = ${key} AND fetched_at > now() - make_interval(days => ${days})`;
  if (hit.length) return { payload: hit[0].payload, cached: true, fetched_at: new Date(hit[0].fetched_at).toISOString() };
  const payload = await build();
  await db.sql`INSERT INTO trade_cache (cache_key, payload, source, fetched_at) VALUES (${key}, ${JSON.stringify(payload)}::jsonb, ${"comtrade-" + mode()}, now())
               ON CONFLICT (cache_key) DO UPDATE SET payload = EXCLUDED.payload, source = EXCLUDED.source, fetched_at = now()`;
  return { payload, cached: false, fetched_at: new Date().toISOString() };
}

export function json(data: unknown, status = 200, maxAge = 300) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": `public, max-age=${maxAge}` } });
}

/** Most recent years to try for annual data (Comtrade lags 1–2 years). */
export function candidateYears() {
  const y = new Date().getUTCFullYear();
  return [y - 1, y - 2, y - 3];
}

export async function logUsage(kind: string, f: { product?: string; hs?: string; origin?: string; target?: string; org?: number | null; member?: number | null; detail?: string }) {
  try { const db = getDatabase(); await db.sql`INSERT INTO usage_log (kind, product, hs, origin, target, org_id, member_id, detail) VALUES (${kind}, ${f.product ?? null}, ${f.hs ?? null}, ${f.origin ?? null}, ${f.target ?? null}, ${f.org ?? null}, ${f.member ?? null}, ${f.detail ?? null})`; } catch { /* non-critical */ }
}

