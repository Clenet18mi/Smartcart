import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";

import { darkColors, lightColors, tokens } from "./tokens";
import { getSettingValue, setSetting } from "@/db/repositories/settingsRepository";

type Theme = typeof tokens & { scheme: "light" | "dark"; setScheme: (value: "light" | "dark" | "system") => Promise<void> };

const ThemeContext = createContext<Theme>({ ...tokens, scheme: "light", setScheme: async () => undefined });

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme() === "dark" ? "dark" : "light";
  const [scheme, setSchemeState] = useState<"light" | "dark">(systemScheme);

  useEffect(() => {
    void (async () => {
      const stored = await getSettingValue("theme_mode");
      const next = stored === "dark" ? "dark" : stored === "light" ? "light" : systemScheme;
      setSchemeState(next);
    })();
  }, [systemScheme]);

  const setScheme = async (value: "light" | "dark" | "system") => {
    const next = value === "system" ? systemScheme : value;
    setSchemeState(next);
    await setSetting("theme_mode", value);
  };

  const palette = scheme === "dark" ? darkColors : lightColors;
  const value = useMemo(() => ({ ...tokens, colors: palette, scheme, setScheme }), [palette, scheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
