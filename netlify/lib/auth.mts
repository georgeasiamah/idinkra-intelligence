// Partner accounts: organisation access codes, signed session cookies, API keys and admin token.
import { getDatabase } from "@netlify/database";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const COOKIE = "idk_s";
const DAY = 86400;

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const token = (bytes = 18) => randomBytes(bytes).toString("base64url");
export const accessCode = () => { const a = randomBytes(9).toString("base64url").replace(/[-_]/g, "x").toUpperCase(); return `${a.slice(0, 4)}-${a.slice(4, 8)}-${a.slice(8, 12)}`; };
export const normCode = (c: string) => String(c || "").trim().toUpperCase().replace(/\s+/g, "");

function secret() { return Netlify.env.get("SESSION_SECRET") || ""; }
export function accountsEnabled() { return secret().length >= 24; }

function safeEq(a: string, b: string) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }

export function sign(payload: Record<string, unknown>) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}
export function verify(tok: string | undefined): any | null {
  if (!tok || !accountsEnabled()) return null;
  const [body, mac] = tok.split(".");
  if (!body || !mac) return null;
  const want = createHmac("sha256", secret()).update(body).digest("base64url");
  if (!safeEq(mac, want)) return null;
  try { const p = JSON.parse(Buffer.from(body, "base64url").toString()); return p.exp > Date.now() / 1000 ? p : null; } catch { return null; }
}
export function cookieValue(req: Request, name = COOKIE) {
  const c = req.headers.get("cookie") || "";
  for (const part of c.split(/;\s*/)) { const i = part.indexOf("="); if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1)); }
  return undefined;
}
export function sessionCookie(payload: { m: number; o: number }, days = 30) {
  const v = sign({ ...payload, exp: Math.floor(Date.now() / 1000) + days * DAY });
  return `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${days * DAY}`;
}
export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export type Session = { member: { id: number; email: string; name: string | null }; org: { id: number; slug: string; name: string; plan: string; brand: any } };

export async function session(req: Request): Promise<Session | null> {
  const p = verify(cookieValue(req));
  if (!p) return null;
  const db = getDatabase();
  const r = await db.sql<any>`SELECT m.id AS mid, m.email, m.name AS mname, o.id AS oid, o.slug, o.name AS oname, o.plan, o.brand
    FROM members m JOIN orgs o ON o.id = m.org_id WHERE m.id = ${p.m} AND o.id = ${p.o} AND o.active`;
  if (!r.length) return null;
  const x = r[0];
  (async () => { try { await db.sql`UPDATE members SET last_seen = now() WHERE id = ${x.mid} AND last_seen < now() - interval '10 minutes'`; } catch { /* non-critical */ } })();
  return { member: { id: x.mid, email: x.email, name: x.mname }, org: { id: x.oid, slug: x.slug, name: x.oname, plan: x.plan, brand: x.brand || {} } };
}

export async function apiOrg(req: Request): Promise<{ id: number; slug: string; name: string } | null> {
  const key = req.headers.get("x-api-key") || "";
  if (key.length < 20) return null;
  const db = getDatabase();
  const r = await db.sql<any>`SELECT id, slug, name FROM orgs WHERE api_key_hash = ${sha(key)} AND active`;
  return r[0] ?? null;
}

export function isAdmin(req: Request) {
  const want = Netlify.env.get("ADMIN_TOKEN") || "";
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  return want.length >= 24 && safeEq(sha(got), sha(want));
}

/* Brand settings a partner may set. Only safe values are kept. */
export function cleanBrand(b: any) {
  const out: Record<string, string> = {};
  const s = (v: any, n: number) => String(v ?? "").replace(/[<>"]/g, "").trim().slice(0, n);
  if (b?.title) out.title = s(b.title, 60);
  if (b?.tagline) out.tagline = s(b.tagline, 120);
  if (/^#[0-9a-fA-F]{6}$/.test(b?.accent || "")) out.accent = b.accent;
  if (/^https:\/\/[^\s"'<>]{4,300}$/.test(b?.logo || "")) out.logo = b.logo;
  if (/^https:\/\/[^\s"'<>]{4,300}$/.test(b?.website || "")) out.website = b.website;
  return out;
}

/* Cheap attribution for usage logging: reads the signed cookie without a database call. */
export function who(req: Request): { org?: number; member?: number } {
  const p = verify(cookieValue(req));
  return p ? { org: p.o, member: p.m } : {};
}
export const internal = (req: Request) => req.headers.get("x-idk-internal") === "1";
