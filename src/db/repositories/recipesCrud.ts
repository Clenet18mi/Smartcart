import { getDb } from "../client";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function createRecipe(input: { name: string; category?: string | null; instructions?: string | null; sourceUrl?: string | null; imageUri?: string | null; }) {
  const db = await getDb();
  const id = makeId("recipe");
  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO recipes (id, name, category, instructions, source_url, image_uri, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [id, input.name.trim(), input.category ?? null, input.instructions ?? null, input.sourceUrl ?? null, input.imageUri ?? null, now, now],
  );
  return id;
}

export async function deleteRecipe(recipeId: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM recipes WHERE id = ?", [recipeId]);
}
