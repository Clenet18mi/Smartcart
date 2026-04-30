import { getDb } from "../client";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function createMealPlan(input: {
  date: string;
  mealType: string;
  recipeId?: string | null;
  note?: string | null;
}) {
  const db = await getDb();
  const id = makeId("meal-plan");
  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO meal_plans (id, date, meal_type, recipe_id, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, input.date, input.mealType, input.recipeId ?? null, input.note ?? null, now, now],
  );
  return id;
}

export async function deleteMealPlan(id: string) {
  const db = await getDb();
  await db.runAsync("DELETE FROM meal_plans WHERE id = ?", [id]);
}
