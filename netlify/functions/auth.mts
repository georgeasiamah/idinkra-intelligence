// POST /api/auth/join   {code, email, name}  -> joins an organisation with its access code, sets session cookie
// GET  /api/auth/me                          -> current member and organisation (or nulls)
// POST /api/auth/logout                      -> clears the session
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { accountsEnabled, clearCookie, normCode, session, sessionCookie, sha } from "../lib/auth.mts";
import { logUsage } from "../lib/comtrade.mts";

const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,}$/i;

export default async (req: Request) => {
  const path = new URL(req.url).pathname;
  if (path.endsWith("/me")) {
    if (!accountsEnabled()) return Response.json({ enabled: false, member: null, org: null }, { headers: { "cache-control": "no-store" } });
    const s = await session(req).catch(() => null);
    return Response.json({ enabled: true, member: s?.member ?? null, org: s?.org ?? null }, { headers: { "cache-control": "no-store" } });
  }
  if (req.method !== "POST") return Response.json({ error: "Method not allowed." }, { status: 405 });
  if (path.endsWith("/logout")) return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json", "set-cookie": clearCookie } });

  if (!accountsEnabled()) return Response.json({ error: "Partner accounts are not switched on yet." }, { status: 503 });
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const email = String(b.email ?? "").trim().toLowerCase(), name = String(b.name ?? "").trim().slice(0, 80), code = normCode(b.code);
  if (!EMAIL.test(email)) return Response.json({ error: "Please enter a valid work email." }, { status: 400 });
  if (code.length < 8) return Response.json({ error: "Please enter your organisation's access code." }, { status: 400 });
  const db = getDatabase();
  const org = await db.sql<any>`SELECT id, slug, name FROM orgs WHERE access_hash = ${sha(code)} AND active`;
  if (!org.length) return Response.json({ error: "That access code was not recognised. Check it with your organisation's administrator." }, { status: 403 });
  const [m] = await db.sql<any>`INSERT INTO members (org_id, email, name) VALUES (${org[0].id}, ${email}, ${name || null})
    ON CONFLICT (org_id, email) DO UPDATE SET name = COALESCE(EXCLUDED.name, members.name), last_seen = now() RETURNING id`;
  await logUsage("join", { org: org[0].id, member: m.id });
  return new Response(JSON.stringify({ ok: true, org: { slug: org[0].slug, name: org[0].name } }), {
    headers: { "content-type": "application/json", "set-cookie": sessionCookie({ m: m.id, o: org[0].id }) },
  });
};

export const config: Config = {
  path: ["/api/auth/join", "/api/auth/me", "/api/auth/logout"],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
