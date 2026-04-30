import { getDb } from "../client";
import { getFallbackActiveListId } from "./activeListRepository";

export type ItemRecord = {
  id: string;
  list_id: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  category_id: string | null;
  category_label?: string | null;
  category_icon?: string | null;
  category_color?: string | null;
  checked: number;
  profile_id: string | null;
  created_at: string;
  updated_at: string;
};

export async function getItemsByList(listId: string) {
  const db = await getDb();
  return db.getAllAsync<ItemRecord>(
    `SELECT 
      i.id, i.list_id, i.name, i.quantity, i.unit, i.category_id, i.checked, i.profile_id, i.created_at, i.updated_at,
      c.label as category_label, c.icon as category_icon, c.color as category_color
    FROM items i
    LEFT JOIN categories c ON i.category_id = c.id
    WHERE i.list_id = ?
    ORDER BY i.checked ASC, i.created_at DESC`,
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
