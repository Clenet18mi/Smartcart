import { useCallback, useEffect, useState } from "react";

import { getRecipes, searchRecipes } from "@/db/repositories/recipesRepository";

export function useRecipes(query?: string) {
  const [recipes, setRecipes] = useState<Awaited<ReturnType<typeof getRecipes>>>([]);

  const refresh = useCallback(async () => {
    if (query && query.trim()) {
      setRecipes(await searchRecipes(query));
    } else {
      setRecipes(await getRecipes());
    }
  }, [query]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { recipes, refresh };
}
