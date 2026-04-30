import { getDb } from "../client";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function createItem(input: { listId: string; name: string; quantity?: string; unit?: string; categoryId?: string | null; profileId?: string | null; }) {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = makeId("item");
  await db.runAsync(
    "INSERT INTO items (id, list_id, name, quantity, unit, category_id, checked, profile_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)",
    [id, input.listId, input.name.trim(), input.quantity ?? null, input.unit ?? null, input.categoryId ?? null, input.profileId ?? null, now, now],
  );
  return id;
}

export async function toggleItemChecked(id: string, checked: boolean) {
  const db = await getDb();
  await db.runAsync("UPDATE items SET checked = ?, updated_at = ? WHERE id = ?", [checked ? 1 : 0, new Date().toISOString(), id]);
}

export async function getOrCreateItemByName(input: { listId: string; name: string; quantity?: string; unit?: string; categoryId?: string | null; profileId?: string | null; }) {
  const db = await getDb();
  const existing = await db.getAllAsync<{ id: string; quantity: string | null; unit: string | null }>(
    "SELECT id, quantity, unit FROM items WHERE list_id = ? AND LOWER(name) = LOWER(?) AND checked = 0 LIMIT 1",
    [input.listId, input.name.trim()],
  );
  if (existing[0]) {
    const current = existing[0];
    const nextQuantity = input.quantity ?? current.quantity ?? null;
    const nextUnit = input.unit ?? current.unit ?? null;
    await db.runAsync(
      "UPDATE items SET quantity = ?, unit = ?, updated_at = ? WHERE id = ?",
      [nextQuantity, nextUnit, new Date().toISOString(), current.id],
    );
    return current.id;
  }
  return createItem(input);
}

export async function addIngredientToList(input: { listId: string; name: string; quantity?: string; unit?: string; categoryId?: string | null; profileId?: string | null; }) {
  return getOrCreateItemByName(input);
}
