import { createContext, PropsWithChildren, useContext } from "react";
import { useColorScheme } from "react-native";

import { tokens } from "./tokens";

type Theme = typeof tokens & { scheme: "light" | "dark" };

const ThemeContext = createContext<Theme>({ ...tokens, scheme: "light" });

export function AppThemeProvider({ children }: PropsWithChildren) {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return <ThemeContext.Provider value={{ ...tokens, scheme }}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(ThemeContext);
}
