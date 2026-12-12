// GET /api/brand?p=slug — public co-branding settings for a partner (name and brand only).
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

export default async (req: Request) => {
  const p = String(new URL(req.url).searchParams.get("p") ?? "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,38}$/.test(p)) return Response.json({ error: "Unknown partner." }, { status: 404 });
  const r = await getDatabase().sql<any>`SELECT slug, name, brand FROM orgs WHERE slug = ${p} AND active`;
  if (!r.length) return Response.json({ error: "Unknown partner." }, { status: 404 });
  return Response.json({ slug: r[0].slug, name: r[0].name, brand: r[0].brand || {} }, { headers: { "cache-control": "public, max-age=300" } });
};

export const config: Config = { path: "/api/brand", method: "GET" };
