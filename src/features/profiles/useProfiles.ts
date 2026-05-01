import { useCallback, useEffect, useState } from "react";

import {
  createProfile,
  getActiveProfile,
  getProfiles,
  setActiveProfile,
  type ProfileRecord,
} from "@/db/repositories/profilesRepository";

/**
 * Ensures at least one profile exists.
 * Called once at app start via useLists → seedDatabase, but profiles might
 * still be empty if the user deleted all data. This hook re-creates a default
 * "Moi" profile in that case so the rest of the UI never sees an empty list.
 */
async function ensureDefaultProfile(): Promise<void> {
  const profiles = await getProfiles();
  if (profiles.length > 0) return;

  const id = await createProfile("Moi", "👤", "#667eea");
  await setActiveProfile(id);
}

export function useProfiles() {
  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [items, active] = await Promise.all([getProfiles(), getActiveProfile()]);
    setProfiles(items);
    setActiveProfileId(active);
  }, []);

  useEffect(() => {
    void (async () => {
      await ensureDefaultProfile();
      await refresh();
    })();
  }, [refresh]);

  const activate = useCallback(
    async (profileId: string) => {
      await setActiveProfile(profileId);
      await refresh();
    },
    [refresh],
  );

  return { profiles, activeProfileId, refresh, activate };
}
