import { useCallback, useEffect, useState } from "react";

import { archiveList, createList } from "@/db/repositories/listsCrud";
import { getFallbackActiveListId, setActiveListId } from "@/db/repositories/activeListRepository";
import { getLists, type ListRecord } from "@/db/repositories/listsRepository";
import { seedDatabase } from "@/db/seed";

export function useLists() {
  const [lists, setLists] = useState<ListRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const data = await getLists();
    setLists(data);
  }, []);

  useEffect(() => {
    void (async () => {
      await seedDatabase();
      await refresh();
      const active = await getFallbackActiveListId();
      if (active) {
        await setActiveListId(active);
      }
      setLoading(false);
    })();
  }, [refresh]);

  const addList = useCallback(async (name: string) => {
    await createList(name);
    await refresh();
  }, [refresh]);

  const removeList = useCallback(async (id: string) => {
    await archiveList(id);
    await refresh();
  }, [refresh]);

  return { lists, loading, refresh, addList, removeList };
}
