import { useCallback, useEffect, useState } from "react";

import { createItem, getOrCreateItemByName } from "@/db/repositories/itemsCrud";
import { toggleItemChecked } from "@/db/repositories/listsCrud";
import { getItemsByList, type ItemRecord } from "@/db/repositories/itemsRepository";

export function useItems(listId?: string) {
  const [items, setItems] = useState<ItemRecord[]>([]);

  const refresh = useCallback(async () => {
    if (!listId) {
      setItems([]);
      return;
    }
    setItems(await getItemsByList(listId));
  }, [listId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addItem = useCallback(async (input: { name: string; quantity?: string; unit?: string; categoryId?: string | null; profileId?: string | null; }) => {
    if (!listId) return;
    await createItem({ listId, ...input });
    await refresh();
  }, [listId, refresh]);

  const addOrMergeItem = useCallback(async (input: { name: string; quantity?: string; unit?: string; categoryId?: string | null; profileId?: string | null; }) => {
    if (!listId) return;
    await getOrCreateItemByName({ listId, ...input });
    await refresh();
  }, [listId, refresh]);

  const toggle = useCallback(async (id: string, checked: boolean) => {
    await toggleItemChecked(id, checked);
    await refresh();
  }, [refresh]);

  return { items, refresh, addItem, addOrMergeItem, toggle };
}
