// Admin (Authorization: Bearer ADMIN_TOKEN)
// GET  /api/admin/orgs                       -> list organisations with member and usage counts
// POST /api/admin/orgs {name, slug, plan, brand}            -> create; returns access code and API key ONCE
// POST /api/admin/orgs {slug, action:"rotate-code"|"rotate-key"|"deactivate"|"activate"|"brand", brand?, plan?}
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";
import { accessCode, cleanBrand, isAdmin, sha, token } from "../lib/auth.mts";

const SLUG = /^[a-z0-9][a-z0-9-]{1,38}$/;

export default async (req: Request) => {
  if (!isAdmin(req)) return Response.json({ error: "Not authorised." }, { status: 401 });
  const db = getDatabase();
  if (req.method === "GET") {
    const rows = await db.sql<any>`SELECT o.slug, o.name, o.plan, o.active, o.brand, o.created_at,
      (SELECT count(*)::int FROM members m WHERE m.org_id = o.id) AS members,
      (SELECT count(*)::int FROM usage_log u WHERE u.org_id = o.id AND u.created_at > now() - interval '30 days') AS events_30d,
      (o.api_key_hash IS NOT NULL) AS has_api_key
      FROM orgs o ORDER BY o.created_at DESC`;
    return Response.json({ orgs: rows }, { headers: { "cache-control": "no-store" } });
  }
  let b: any; try { b = await req.json(); } catch { return Response.json({ error: "Invalid JSON." }, { status: 400 }); }
  const slug = String(b.slug ?? "").toLowerCase().trim();
  if (!SLUG.test(slug)) return Response.json({ error: "Slug must be 2–39 lower-case letters, numbers or hyphens." }, { status: 400 });

  if (!b.action) {
    const name = String(b.name ?? "").trim().slice(0, 100);
    if (!name) return Response.json({ error: "Name required." }, { status: 400 });
    const code = accessCode(), key = "idk_" + token(24);
    try {
      await db.sql`INSERT INTO orgs (slug, name, plan, access_hash, api_key_hash, brand) VALUES (${slug}, ${name}, ${String(b.plan || "pilot").slice(0, 20)}, ${sha(code)}, ${sha(key)}, ${JSON.stringify(cleanBrand(b.brand))}::jsonb)`;
    } catch (e) { return Response.json({ error: "Could not create (slug may already exist)." }, { status: 409 }); }
    return Response.json({ ok: true, slug, access_code: code, api_key: key, note: "Store these now: they are not shown again." }, { headers: { "cache-control": "no-store" } });
  }
  const exists = await db.sql<any>`SELECT id FROM orgs WHERE slug = ${slug}`;
  if (!exists.length) return Response.json({ error: "No such organisation." }, { status: 404 });
  switch (b.action) {
    case "rotate-code": { const code = accessCode(); await db.sql`UPDATE orgs SET access_hash = ${sha(code)} WHERE slug = ${slug}`; return Response.json({ ok: true, access_code: code }); }
    case "rotate-key": { const key = "idk_" + token(24); await db.sql`UPDATE orgs SET api_key_hash = ${sha(key)} WHERE slug = ${slug}`; return Response.json({ ok: true, api_key: key }); }
    case "deactivate": await db.sql`UPDATE orgs SET active = false WHERE slug = ${slug}`; return Response.json({ ok: true });
    case "activate": await db.sql`UPDATE orgs SET active = true WHERE slug = ${slug}`; return Response.json({ ok: true });
    case "brand": await db.sql`UPDATE orgs SET brand = ${JSON.stringify(cleanBrand(b.brand))}::jsonb, plan = COALESCE(${b.plan ? String(b.plan).slice(0, 20) : null}, plan) WHERE slug = ${slug}`; return Response.json({ ok: true });
    default: return Response.json({ error: "Unknown action." }, { status: 400 });
  }
};

export const config: Config = { path: "/api/admin/orgs", rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] } };
