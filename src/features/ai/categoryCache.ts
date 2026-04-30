/**
 * categoryCache.ts
 *
 * Persistent cache for AI-categorised item names.
 * Stored in the `settings` table under the key `ai_cat_cache`
 * as a JSON map { [lowerCaseName]: categorySlug }.
 *
 * The in-memory map is populated on first use so subsequent
 * look-ups never hit the DB.
 */

import { getSetting, setSetting } from "@/db/repositories/settingsRepository";

const CACHE_KEY = "ai_cat_cache";
let memCache: Record<string, string> | null = null;

async function load(): Promise<Record<string, string>> {
  if (memCache !== null) return memCache;
  try {
    const raw = await getSetting(CACHE_KEY);
    memCache = raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    memCache = {};
  }
  return memCache;
}

async function persist(cache: Record<string, string>) {
  await setSetting(CACHE_KEY, JSON.stringify(cache));
}

export async function getCachedCategory(name: string): Promise<string | null> {
  const cache = await load();
  return cache[name.trim().toLowerCase()] ?? null;
}

export async function setCachedCategory(name: string, category: string): Promise<void> {
  const cache = await load();
  cache[name.trim().toLowerCase()] = category;
  await persist(cache);
}