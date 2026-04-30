import { useCallback, useEffect, useState } from "react";

import { getActiveProfile, getProfiles, setActiveProfile, type ProfileRecord } from "@/db/repositories/profilesRepository";

export function useProfiles() {
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [items, active] = await Promise.all([getProfiles(), getActiveProfile()]);
    setProfiles(items);
    setActiveProfileId(active);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const activate = useCallback(async (profileId: string) => {
    await setActiveProfile(profileId);
    await refresh();
  }, [refresh]);

  return { profiles, activeProfileId, refresh, activate };
}
