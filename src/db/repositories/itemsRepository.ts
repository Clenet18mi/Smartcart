import { getDb } from "../client";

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
  return db.getAllAsync<ItemRecord>("SELECT * FROM items WHERE list_id = ? ORDER BY checked ASC, created_at DESC", [listId]);
}
