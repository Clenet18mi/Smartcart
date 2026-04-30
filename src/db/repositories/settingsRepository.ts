import { getDb } from "../client";

export async function getSetting(key: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ value: string }>("SELECT value FROM settings WHERE key = ? LIMIT 1", [key]);
  return rows[0]?.value ?? null;
}
