import { getLists } from "./listsRepository";
import { getSettingValue, setSetting } from "./settingsRepository";

const ACTIVE_LIST_KEY = "active_list_id";

export async function getActiveListId() {
  return getSettingValue(ACTIVE_LIST_KEY);
}

export async function setActiveListId(listId: string) {
  await setSetting(ACTIVE_LIST_KEY, listId);
}

export async function getFallbackActiveListId() {
  const active = await getActiveListId();
  if (active) return active;
  const lists = await getLists();
  return lists[0]?.id ?? null;
}
