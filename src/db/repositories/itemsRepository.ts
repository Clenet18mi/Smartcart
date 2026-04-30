import { getDb } from "../client";
import { getFallbackActiveListId } from "./activeListRepository";

export type ItemRecord = {
  id: string;
  list_id: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  category_id: string | null;
  checked: number;
  profile_id: string | null;
  created_at: string;
  updated_at: string;
};

export async function getItemsByList(listId: string) {
  const db = await getDb();
  return db.getAllAsync<ItemRecord>(
    "SELECT * FROM items WHERE list_id = ? ORDER BY checked ASC, created_at DESC",
    [listId],
  );
}

export async function getUncheckedCountForActiveList(): Promise<number> {
  try {
    const listId = await getFallbackActiveListId();
    if (!listId) return 0;
    const db = await getDb();
    const result = await db.getFirstAsync<{ cnt: number }>(
      "SELECT COUNT(*) as cnt FROM items WHERE list_id = ? AND checked = 0",
      [listId],
    );
    return result?.cnt ?? 0;
  } catch {
    return 0;
  }
}
