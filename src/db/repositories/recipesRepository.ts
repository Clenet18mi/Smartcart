import { getDb } from "../client";

export type RecipeRecord = {
  id: string;
  name: string;
  category: string | null;
  instructions: string | null;
  source_url: string | null;
  image_uri: string | null;
  created_at: string;
  updated_at: string;
};

export async function getRecipes() {
  const db = await getDb();
  return db.getAllAsync<RecipeRecord>("SELECT * FROM recipes ORDER BY updated_at DESC");
}

export async function getRecipeById(recipeId: string) {
  const db = await getDb();
  const rows = await db.getAllAsync<RecipeRecord>("SELECT * FROM recipes WHERE id = ? LIMIT 1", [recipeId]);
  return rows[0] ?? null;
}

export async function searchRecipes(query: string) {
  const db = await getDb();
  return db.getAllAsync<RecipeRecord>(
    `SELECT r.* FROM recipes AS r JOIN recipes_fts AS fts ON r.id = fts.id WHERE fts.name MATCH ? OR fts.instructions MATCH ? ORDER BY r.updated_at DESC`,
    [`*${query}*`, `*${query}*`]
  );
}
