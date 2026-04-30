import { getDb } from "../client";

export type RecipeIngredientRecord = {
  id: string;
  recipe_id: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  category_id: string | null;
  sort_order: number;
};

export async function getIngredientsByRecipe(recipeId: string) {
  const db = await getDb();
  return db.getAllAsync<RecipeIngredientRecord>("SELECT * FROM recipe_ingredients WHERE recipe_id = ? ORDER BY sort_order ASC", [recipeId]);
}
