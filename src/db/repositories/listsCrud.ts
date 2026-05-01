import { getDb } from "../client";


export async function createItem(input: {
  listId: string;
  name: string;
  quantity?: string;
  unit?: string;
  categoryId?: string | null;
  profileId?: string | null;
}) {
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
  await db.runAsync(
    "UPDATE items SET checked = ?, updated_at = ? WHERE id = ?",
    [checked ? 1 : 0, new Date().toISOString(), id],
  );
}

export async function updateItemProfile(id: string, profileId: string) {
  const db = await getDb();
  await db.runAsync("UPDATE items SET profile_id = ?, updated_at = ? WHERE id = ?", [profileId, new Date().toISOString(), id]);
}

export async function deleteItem(id: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM items WHERE id = ?", [id]);
}

export async function updateItem(
  id: string,
  input: { name?: string; quantity?: string | null; unit?: string | null; categoryId?: string | null; profileId?: string | null },
) {
  const db = await getDb();
  const fields: string[] = [];
  const values: (string | null)[] = [];
  if (input.name !== undefined) { fields.push("name = ?"); values.push(input.name.trim()); }
  if (input.quantity !== undefined) { fields.push("quantity = ?"); values.push(input.quantity ?? null); }
  if (input.unit !== undefined) { fields.push("unit = ?"); values.push(input.unit ?? null); }
  if (input.categoryId !== undefined) { fields.push("category_id = ?"); values.push(input.categoryId ?? null); }
  if (input.profileId !== undefined) { fields.push("profile_id = ?"); values.push(input.profileId ?? null); }
  if (fields.length === 0) return;
  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  await db.runAsync(`UPDATE items SET ${fields.join(", ")} WHERE id = ?`, [...values, id]);
}

export async function clearCheckedItems(listId: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM items WHERE list_id = ? AND checked = 1", [listId]);
}

export async function getOrCreateItemByName(input: {
  listId: string;
  name: string;
  quantity?: string;
  unit?: string;
  categoryId?: string | null;
  profileId?: string | null;
}) {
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

export async function addIngredientToList(input: {
  listId: string;
  name: string;
  quantity?: string;
  unit?: string;
  categoryId?: string | null;
  profileId?: string | null;
}) {
  return getOrCreateItemByName(input);
}
function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function createList(name: string, color = "#1DB954") {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = makeId("list");
  await db.runAsync("INSERT INTO lists (id, name, color, is_archived, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)", [id, name.trim(), color, now, now]);
  return id;
}

export async function updateList(id: string, name: string) {
  const db = await getDb();
  await db.runAsync("UPDATE lists SET name = ?, updated_at = ? WHERE id = ?", [name.trim(), new Date().toISOString(), id]);
}

export async function archiveList(id: string) {
  const db = await getDb();
  await db.runAsync("UPDATE lists SET is_archived = 1, updated_at = ? WHERE id = ?", [new Date().toISOString(), id]);
}

/** Restaure une liste archivée (Feature 7) */
export async function restoreList(id: string) {
  const db = await getDb();
  await db.runAsync("UPDATE lists SET is_archived = 0, updated_at = ? WHERE id = ?", [new Date().toISOString(), id]);
}

/** Supprime définitivement une liste et ses articles (Feature 7) */
export async function deleteListPermanently(id: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM items WHERE list_id = ?", [id]);
  await db.runAsync("DELETE FROM lists WHERE id = ?", [id]);
}