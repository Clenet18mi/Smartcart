import { getDb } from "../client";

export type ListRecord = { id: string; name: string; color: string; is_archived: number; created_at: string; updated_at: string };

export async function getLists() {
  const db = await getDb();
  return db.getAllAsync<ListRecord>("SELECT * FROM lists WHERE is_archived = 0 ORDER BY created_at DESC");
}

/** Retourne toutes les listes archivées (Feature #7). */
export async function getArchivedLists() {
  const db = await getDb();
  return db.getAllAsync<ListRecord>("SELECT * FROM lists WHERE is_archived = 1 ORDER BY updated_at DESC");
}