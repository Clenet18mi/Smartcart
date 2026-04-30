import { getDb } from "../client";

export type ProfileRecord = {
  id: string;
  name: string;
  avatar: string;
  color: string;
  is_active: number;
  created_at: string;
};

export async function getProfiles() {
  const db = await getDb();
  return db.getAllAsync<ProfileRecord>("SELECT * FROM profiles ORDER BY created_at ASC");
}

export async function getActiveProfile() {
  const db = await getDb();
  const rows = await db.getAllAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'active_profile_id' LIMIT 1");
  return rows[0]?.value ?? null;
}

export async function setActiveProfile(profileId: string) {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO settings (key, value, updated_at) VALUES ('active_profile_id', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    [profileId, now],
  );
  await db.runAsync("UPDATE profiles SET is_active = CASE WHEN id = ? THEN 1 ELSE 0 END", [profileId]);
}

export async function createProfile(name: string, avatar: string, color: string) {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = `profile-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  await db.runAsync(
    "INSERT INTO profiles (id, name, avatar, color, is_active, created_at) VALUES (?, ?, ?, ?, 0, ?)",
    [id, name.trim(), avatar, color, now],
  );
  return id;
}
