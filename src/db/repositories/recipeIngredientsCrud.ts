import { getDb } from "../client";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function addRecipeIngredient(input: { recipeId: string; name: string; quantity?: string; unit?: string; categoryId?: string | null; sortOrder?: number; }) {
  const db = await getDb();
  const id = makeId("recipe-ingredient");
  await db.runAsync(
    "INSERT INTO recipe_ingredients (id, recipe_id, name, quantity, unit, category_id, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, input.recipeId, input.name.trim(), input.quantity ?? null, input.unit ?? null, input.categoryId ?? null, input.sortOrder ?? 0],
  );
  return id;
}
