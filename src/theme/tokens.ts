// ─────────────────────────────────────────────────────────────────────────────
//  SmartCart – Design Tokens
// ─────────────────────────────────────────────────────────────────────────────

/** Centralized font-family names (loaded in app/_layout.tsx). */
export const FONTS = {
  /** Syne ExtraBold 800 – screen titles, big numbers, modal titles. */
  displayBold: "Syne_800ExtraBold",
  /** Syne Bold 700 – section headings, tab labels. */
  displaySemi: "Syne_700Bold",
  /** DM Sans Regular 400 – body text, descriptions, meta. */
  body: "DMSans_400Regular",
  /** DM Sans Medium 500 – buttons, labels, toast messages. */
  bodyMedium: "DMSans_500Medium",
  /** DM Sans Bold 700 – item names, strong labels. */
  bodySemi: "DMSans_700Bold",
} as const;

export const lightColors = {
  primary: "#1DB954",
  primaryDark: "#14943E",
  secondary: "#0A2540",
  accent: "#FF6B35",
  success: "#1DB954",
  warning: "#FF9500",
  error: "#FF3B30",
  bg: "#F0F4F0",
  surface: "#FFFFFF",
  surface2: "#F7FAF7",
  surface3: "#EDF2ED",
  border: "#DDE8DD",
  text: "#0A2540",
  text2: "#4A5568",
  text3: "#8FA0A0",
  textInv: "#FFFFFF",
};

export const darkColors = {
  primary: "#46E071",
  primaryDark: "#1DB954",
  secondary: "#E6EDF3",
  accent: "#FF8A5B",
  success: "#46E071",
  warning: "#FFB020",
  error: "#FF6B6B",
  bg: "#0D1117",
  surface: "#161B22",
  surface2: "#1C2128",
  surface3: "#21262D",
  border: "#30363D",
  text: "#E6EDF3",
  text2: "#A7B1BC",
  text3: "#6E7681",
  textInv: "#FFFFFF",
};

export const tokens = {
  colors: lightColors,
  radius: {
    sm: 8,
    md: 14,
    lg: 22,
    xl: 30,
    full: 999,
  },
  shadow: {
    sm: {
      shadowColor: "#000000",
      shadowOpacity: 0.07,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 2,
    },
    md: {
      shadowColor: "#000000",
      shadowOpacity: 0.13,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 4 },
      elevation: 4,
    },
  },
};