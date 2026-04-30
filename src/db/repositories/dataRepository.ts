import { getDb } from "../client";
import type { SQLiteBindValue } from "expo-sqlite";

const tables = ["lists", "items", "categories", "settings", "profiles", "recipes", "recipe_ingredients", "meal_plans"] as const;

export async function exportAllData() {
  const db = await getDb();
  const payload: Record<string, unknown[]> = {};
  for (const table of tables) {
    payload[table] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${table}`);
  }
  return payload;
}

export async function importAllData(payload: Record<string, unknown[]>) {
  const db = await getDb();
  await db.execAsync("BEGIN TRANSACTION;");
  try {
    for (const table of tables) {
      await db.runAsync(`DELETE FROM ${table}`);
      for (const row of payload[table] ?? []) {
        const keys = Object.keys(row as Record<string, unknown>);
        const values = keys.map((key) => (row as Record<string, unknown>)[key]) as SQLiteBindValue[];
        const placeholders = keys.map(() => "?").join(", ");
        await db.runAsync(`INSERT INTO ${table} (${keys.join(", ")}) VALUES (${placeholders})`, ...values);
      }
    }
    await db.execAsync("COMMIT;");
  } catch (error) {
    await db.execAsync("ROLLBACK;");
    throw error;
  }
}
