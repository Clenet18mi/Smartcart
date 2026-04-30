import * as SQLite from "expo-sqlite";

import { schemaSql } from "./schema";

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync("smartcart.db");
    for (const statement of schemaSql.split(";").map((part) => part.trim()).filter(Boolean)) {
      await db.execAsync(`${statement};`);
    }
  }
  return db;
}
