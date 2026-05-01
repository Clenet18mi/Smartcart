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

/**
 * Supprime un profil et désassigne ses articles (Feature 3).
 * Si le profil supprimé était actif, active automatiquement le premier restant.
 */
export async function deleteProfile(profileId: string) {
  const db = await getDb();

  // Désassigner les articles de ce profil
  await db.runAsync(
    "UPDATE items SET profile_id = NULL, updated_at = ? WHERE profile_id = ?",
    [new Date().toISOString(), profileId],
  );

  // Vérifier si c'était le profil actif
  const activeSetting = await db.getAllAsync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'active_profile_id' LIMIT 1",
  );
  const wasActive = activeSetting[0]?.value === profileId;

  // Supprimer le profil
  await db.runAsync("DELETE FROM profiles WHERE id = ?", [profileId]);

  // Si c'était le profil actif, activer le premier profil restant
  if (wasActive) {
    const remaining = await db.getAllAsync<{ id: string }>(
      "SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1",
    );
    if (remaining[0]) {
      await setActiveProfile(remaining[0].id);
    }
  }
}
