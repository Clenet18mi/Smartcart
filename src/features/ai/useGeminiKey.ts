import { useEffect, useMemo, useState } from "react";

import { deleteGeminiKey, getGeminiKey, setGeminiKey } from "./aiKeyStore";
import { validateGeminiKey } from "./aiService";

type Status = "none" | "valid" | "invalid";

export function useGeminiKey() {
  const [key, setKeyState] = useState("");
  const [reveal, setReveal] = useState(false);
  const [status, setStatus] = useState<Status>("none");

  useEffect(() => {
    void (async () => {
      const stored = await getGeminiKey();
      if (stored) {
        setKeyState(stored);
        setStatus("valid");
      }
    })();
  }, []);

  const masked = useMemo(() => (key ? "•".repeat(Math.max(8, key.length)) : ""), [key]);

  async function setKey(next: string) {
    setKeyState(next);
    if (!next.trim()) {
      setStatus("none");
      await deleteGeminiKey();
      return;
    }
    await setGeminiKey(next.trim());
    setStatus("valid");
  }

  async function testKey() {
    if (!key.trim()) {
      setStatus("none");
      return;
    }
    const ok = await validateGeminiKey(key.trim());
    setStatus(ok ? "valid" : "invalid");
  }

  async function removeKey() {
    setKeyState("");
    setStatus("none");
    await deleteGeminiKey();
  }

  return { key, masked, reveal, setReveal, status, setKey, testKey, removeKey };
}
