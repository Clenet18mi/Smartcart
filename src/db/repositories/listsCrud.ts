import { getDb } from "../client";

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
