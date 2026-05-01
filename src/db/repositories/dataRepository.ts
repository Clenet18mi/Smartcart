import { getDb } from "../client";
import type { SQLiteBindValue } from "expo-sqlite";

const tables = [
  "meal_plans",
  "recipe_ingredients",
  "recipes",
  "items",
  "lists",
  "categories",
  "profiles",
  "settings",
] as const;

const exportTables = [
  "lists",
  "items",
  "categories",
  "settings",
  "profiles",
  "recipes",
  "recipe_ingredients",
  "meal_plans",
] as const;

// ── Export complet ────────────────────────────────────────────────────────────

export async function exportAllData() {
  const db = await getDb();
  const payload: Record<string, unknown[]> = {};
  for (const table of exportTables) {
    payload[table] = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM ${table}`,
    );
  }
  return payload;
}

// ── Export partiel : une liste + ses articles ─────────────────────────────────

export async function exportList(listId: string) {
  const db = await getDb();

  const list = await db.getAllAsync<Record<string, unknown>>(
    "SELECT * FROM lists WHERE id = ? LIMIT 1",
    [listId],
  );
  if (list.length === 0) throw new Error(`Liste introuvable : ${listId}`);

  const items = await db.getAllAsync<Record<string, unknown>>(
    "SELECT * FROM items WHERE list_id = ?",
    [listId],
  );

  // Catégories référencées par les articles
  const categoryIds = [
    ...new Set(
      items
        .map((i) => (i as { category_id?: string | null }).category_id)
        .filter((v): v is string => typeof v === "string"),
    ),
  ];
  let categories: Record<string, unknown>[] = [];
  if (categoryIds.length > 0) {
    const placeholders = categoryIds.map(() => "?").join(", ");
    categories = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM categories WHERE id IN (${placeholders})`,
      categoryIds,
    );
  }

  return {
    _type: "smartcart_list_export",
    _version: 1,
    list: list[0],
    items,
    categories,
  };
}

// ── Export partiel : une recette + ses ingrédients ───────────────────────────

export async function exportRecipe(recipeId: string) {
  const db = await getDb();

  const recipe = await db.getAllAsync<Record<string, unknown>>(
    "SELECT * FROM recipes WHERE id = ? LIMIT 1",
    [recipeId],
  );
  if (recipe.length === 0) throw new Error(`Recette introuvable : ${recipeId}`);

  const ingredients = await db.getAllAsync<Record<string, unknown>>(
    "SELECT * FROM recipe_ingredients WHERE recipe_id = ? ORDER BY sort_order ASC",
    [recipeId],
  );

  return {
    _type: "smartcart_recipe_export",
    _version: 1,
    recipe: recipe[0],
    ingredients,
  };
}

// ── Import complet ────────────────────────────────────────────────────────────

export async function importAllData(payload: Record<string, unknown[]>) {
  const db = await getDb();
  await db.execAsync("BEGIN TRANSACTION;");
  try {
    for (const table of exportTables) {
      await db.runAsync(`DELETE FROM ${table}`);
      for (const row of payload[table] ?? []) {
        const keys = Object.keys(row as Record<string, unknown>);
        const values = keys.map(
          (key) => (row as Record<string, unknown>)[key],
        ) as SQLiteBindValue[];
        const placeholders = keys.map(() => "?").join(", ");
        await db.runAsync(
          `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${placeholders})`,
          ...values,
        );
      }
    }
    await db.execAsync("COMMIT;");
  } catch (error) {
    await db.execAsync("ROLLBACK;");
    throw error;
  }
}

// ── Suppression totale ────────────────────────────────────────────────────────

export async function deleteAllData() {
  const db = await getDb();
  await db.execAsync("BEGIN TRANSACTION;");
  try {
    for (const table of tables) {
      await db.runAsync(`DELETE FROM ${table}`);
    }
    await db.execAsync("COMMIT;");
  } catch (error) {
    await db.execAsync("ROLLBACK;");
    throw error;
  }
}