// Daily data-retention job (privacy notice): usage records older than 24 months,
// and members of deactivated organisations idle for 12 months, are deleted.
import type { Config } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

export default async () => {
  const db = getDatabase();
  const a = await db.sql`DELETE FROM usage_log WHERE created_at < now() - interval '24 months'`;
  const b = await db.sql`DELETE FROM members m USING orgs o WHERE m.org_id = o.id AND NOT o.active AND m.last_seen < now() - interval '12 months'`;
  try { await db.sql`INSERT INTO refresh_log (job, status, rows) VALUES ('purge', 'ok', ${((a as any).count ?? 0) + ((b as any).count ?? 0)})`; } catch { /* non-critical */ }
  return new Response("ok");
};

export const config: Config = { schedule: "41 3 * * *" };
