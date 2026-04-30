/**
 * useAutoCategory.ts
 *
 * Given an item name and a Gemini key, returns a `resolveCategoryId`
 * function that:
 *  1. Checks the local cache first.
 *  2. If no cache hit, calls Gemini `categorizeItem`.
 *  3. Fuzzy-matches the returned label against the `categories` DB table.
 *  4. Persists the result in cache.
 *  5. Returns the matching `category_id` (or null if nothing matched).
 */

import { useCallback } from "react";

import { getCategories } from "@/db/repositories/categoriesRepository";
import { categorizeItem } from "@/features/ai/aiService";
import { getCachedCategory, setCachedCategory } from "@/features/ai/categoryCache";

type CategoryRow = { id: string; slug: string; label: string; icon: string; color: string };

export function useAutoCategory(apiKey: string, aiEnabled: boolean) {
  const resolveCategoryId = useCallback(
    async (itemName: string): Promise<string | null> => {
      if (!aiEnabled || !itemName.trim()) return null;

      try {
        // 1. Cache hit?
        const cached = await getCachedCategory(itemName);
        const categories = (await getCategories()) as CategoryRow[];

        let categoryLabel = cached;

        // 2. Call Gemini if no cache
        if (!categoryLabel) {
          categoryLabel = await categorizeItem(apiKey, itemName);
          await setCachedCategory(itemName, categoryLabel);
        }

        if (!categoryLabel) return null;

        // 3. Match label (case-insensitive) against slug, label, or partial
        const lower = categoryLabel.toLowerCase();
        const match = categories.find(
          (c) =>
            c.slug.toLowerCase() === lower ||
            c.label.toLowerCase() === lower ||
            lower.includes(c.label.toLowerCase()) ||
            c.label.toLowerCase().includes(lower),
        );

        return match?.id ?? null;
      } catch {
        return null;
      }
    },
    [apiKey, aiEnabled],
  );

  return { resolveCategoryId };
}