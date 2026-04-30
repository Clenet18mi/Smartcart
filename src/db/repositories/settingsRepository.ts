import { getDb } from "../client";

export async function getSetting(key: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<{ value: string }>("SELECT value FROM settings WHERE key = ? LIMIT 1", [key]);
  return rows[0]?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    [key, value, now],
  );
}

export async function getSettingValue(key: string) {
  return getSetting(key);
}
