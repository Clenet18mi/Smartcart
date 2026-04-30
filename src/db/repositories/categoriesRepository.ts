import { getDb } from "../client";

export async function getCategories() {
  const db = await getDb();
  return db.getAllAsync("SELECT * FROM categories ORDER BY sort_order ASC, label ASC");
}
