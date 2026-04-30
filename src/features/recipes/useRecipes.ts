import { useCallback, useEffect, useState } from "react";

import { getRecipes } from "@/db/repositories/recipesRepository";

export function useRecipes() {
  const [recipes, setRecipes] = useState<Awaited<ReturnType<typeof getRecipes>>>([]);

  const refresh = useCallback(async () => {
    setRecipes(await getRecipes());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { recipes, refresh };
}
