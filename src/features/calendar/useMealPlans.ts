import { useCallback, useEffect, useState } from "react";

import { getMealPlansForMonth } from "@/db/repositories/mealPlansRepository";

export function useMealPlans(monthPrefix: string) {
  const [mealPlans, setMealPlans] = useState<Awaited<ReturnType<typeof getMealPlansForMonth>>>([]);

  const refresh = useCallback(async () => {
    setMealPlans(await getMealPlansForMonth(monthPrefix));
  }, [monthPrefix]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { mealPlans, refresh };
}
