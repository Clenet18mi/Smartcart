import { getDb } from "./client";

export async function seedDatabase() {
  const db = await getDb();

  const listCount = await db.getFirstAsync<{ count: number }>("SELECT COUNT(*) as count FROM lists");
  if ((listCount?.count ?? 0) > 0) {
    return;
  }

  const now = new Date().toISOString();
  await db.runAsync(
    "INSERT INTO lists (id, name, color, is_archived, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
    ["list-week", "Semaine", "#1DB954", now, now],
  );
  await db.runAsync(
    "INSERT INTO lists (id, name, color, is_archived, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
    ["list-apero", "Apéro", "#FF6B35", now, now],
  );
  await db.runAsync(
    "INSERT INTO lists (id, name, color, is_archived, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
    ["list-baby", "Bébé", "#667eea", now, now],
  );

  await db.runAsync(
    "INSERT INTO categories (id, slug, label, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
    ["cat-veg", "legumes", "Légumes", "🥦", "#1DB954", 1],
  );
  await db.runAsync(
    "INSERT INTO categories (id, slug, label, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
    ["cat-boisson", "boissons", "Boissons", "🥤", "#4C6FFF", 2],
  );
  await db.runAsync(
    "INSERT INTO categories (id, slug, label, icon, color, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
    ["cat-fec", "feculents", "Féculents", "🌾", "#FF9500", 3],
  );

  await db.runAsync(
    "INSERT INTO profiles (id, name, avatar, color, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)",
    ["profile-me", "Moi", "👤", "#667eea", now],
  );
  await db.runAsync(
    "INSERT INTO profiles (id, name, avatar, color, is_active, created_at) VALUES (?, ?, ?, ?, 0, ?)",
    ["profile-partner", "Conjoint·e", "👩", "#f5576c", now],
  );
  await db.runAsync(
    "INSERT INTO profiles (id, name, avatar, color, is_active, created_at) VALUES (?, ?, ?, ?, 0, ?)",
    ["profile-child", "Enfant", "🧒", "#43e97b", now],
  );
  await db.runAsync(
    "INSERT INTO settings (key, value, updated_at) VALUES ('active_profile_id', ?, ?) ON CONFLICT(key) DO NOTHING",
    ["profile-me", now],
  );

  await db.runAsync(
    "INSERT INTO items (id, list_id, name, quantity, unit, category_id, checked, profile_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)",
    ["item-1", "list-week", "Tomates cerise", "2", "barquettes", "cat-veg", null, now, now],
  );
  await db.runAsync(
    "INSERT INTO items (id, list_id, name, quantity, unit, category_id, checked, profile_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)",
    ["item-2", "list-week", "Lait d'amande", "1", "L", "cat-boisson", null, now, now],
  );
  await db.runAsync(
    "INSERT INTO items (id, list_id, name, quantity, unit, category_id, checked, profile_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)",
    ["item-3", "list-week", "Pâtes", "2", "packs", "cat-fec", null, now, now],
  );
  await db.runAsync(
    "INSERT INTO items (id, list_id, name, quantity, unit, category_id, checked, profile_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)",
    ["item-4", "list-apero", "Chips", "1", "sachet", null, null, now, now],
  );
}
