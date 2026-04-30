import { getDb } from "../client";

export async function getProfiles() {
  const db = await getDb();
  return db.getAllAsync("SELECT * FROM profiles ORDER BY created_at ASC");
}
