// Scheduled hourly (UTC): refreshes a rotating batch of World Bank indicators into the database,
// so every indicator is refreshed at least once a day.
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

export const INDICATORS = [
  "NY.GDP.MKTP.CD", "NY.GDP.MKTP.KD.ZG", "NY.GDP.PCAP.CD", "FP.CPI.TOTL.ZG", "SP.POP.GROW", "SP.POP.TOTL",
  "NE.EXP.GNFS.CD", "NE.IMP.GNFS.CD", "NE.TRD.GNFS.ZS", "TM.TAX.MRCH.WM.AR.ZS", "LP.LPI.OVRL.XQ", "BX.KLT.DINV.WD.GD.ZS",
  "NE.CON.PRVT.PC.KD", "SP.URB.TOTL.IN.ZS", "IT.NET.USER.ZS", "EG.FEC.RNEW.ZS", "EN.GHG.ALL.PC.CE.AR5", "EN.GHG.ALL.MT.CE.AR5",
  "AG.LND.FRST.ZS", "IC.BRE.IT.OS", "IC.BRE.IT.P1", "LP.LPI.CUST.XQ", "IC.CUS.DURS.IM", "TM.TAX.TCOM.WM.AR.ZS", "TM.TAX.MANF.WM.AR.ZS",
];
const PER_RUN = 3;

async function pull(code: string) {
  const url = `https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&mrnev=1&per_page=400`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${code}: HTTP ${res.status}`);
  const j: any = await res.json();
  const rows: any[] = Array.isArray(j) && Array.isArray(j[1]) ? j[1] : [];
  return rows.filter(r => r.countryiso3code && r.countryiso3code.length === 3 && r.value !== null)
    .map(r => ({ iso3: r.countryiso3code, code: code.toLowerCase().replaceAll(".", "_"), year: Number(r.date), value: Number(r.value) }));
}

export default async () => {
  const db = getDatabase();
  const hour = new Date().getUTCHours();
  const start = (hour * PER_RUN) % INDICATORS.length;
  const batch = Array.from({ length: PER_RUN }, (_, i) => INDICATORS[(start + i) % INDICATORS.length]);
  const results = await Promise.allSettled(batch.map(pull));
  let total = 0; const errors: string[] = [];
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    if (r.status === "rejected") { errors.push(String(r.reason)); continue; }
    if (!r.value.length) continue;
    await db.pool.query(
      `INSERT INTO indicators (iso3, code, year, value, fetched_at)
       SELECT iso3, code, year, value, now() FROM jsonb_to_recordset($1::jsonb) AS x(iso3 text, code text, year int, value float8)
       ON CONFLICT (iso3, code) DO UPDATE SET year=EXCLUDED.year, value=EXCLUDED.value, fetched_at=now()`,
      [JSON.stringify(r.value)]);
    total += r.value.length;
  }
  await db.sql`INSERT INTO refresh_log (job, status, detail, rows) VALUES ('world-bank', ${errors.length ? "partial" : "ok"}, ${batch.join(",") + (errors.length ? " | " + errors.join("; ") : "")}, ${total})`;
};

export const config: Config = { schedule: "7 * * * *" }; // every hour at :07 UTC
