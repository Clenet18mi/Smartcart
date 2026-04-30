import { getDb } from "../client";

export type MealPlanRecord = {
  id: string;
  date: string;
  meal_type: string;
  recipe_id: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
  recipe_name: string | null;
};

export async function getMealPlansForMonth(monthPrefix: string) {
  const db = await getDb();
  return db.getAllAsync<MealPlanRecord>(
    `SELECT meal_plans.*, recipes.name as recipe_name
     FROM meal_plans
     LEFT JOIN recipes ON recipes.id = meal_plans.recipe_id
     WHERE meal_plans.date LIKE ?
     ORDER BY meal_plans.date ASC`,
    [`${monthPrefix}%`],
  );
}

export async function getMealPlansByDateRange(start: string, end: string) {
  const db = await getDb();
  return db.getAllAsync<MealPlanRecord>(
    `SELECT meal_plans.*, recipes.name as recipe_name
     FROM meal_plans
     LEFT JOIN recipes ON recipes.id = meal_plans.recipe_id
     WHERE meal_plans.date BETWEEN ? AND ?
     ORDER BY meal_plans.date ASC`,
    [start, end],
  );
}
