import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";

export type ToastTone = "info" | "success" | "warning" | "error";

/** Emoji icon per tone */
const TONE_ICON: Record<ToastTone, string> = {
  info:    "ℹ️",
  success: "✅",
  warning: "⚠️",
  error:   "❌",
};

/**
 * Toast
 *
 * FIX: `success` previously mapped to `colors.secondary` (#0A2540, dark navy)
 * which made green toasts look black. Now each tone maps to its semantic colour:
 *   • info    → surface (neutral pill with border)
 *   • success → success (green)
 *   • warning → warning (amber)
 *   • error   → error   (red)
 *
 * FIX: text and border colours were static `tokens.colors.*`; now fully dynamic.
 * FIX: font is DM Sans Medium for readable, branded messages.
 */
export function Toast({
  message,
  tone = "info",
}: {
  message: string;
  tone?: ToastTone;
}) {
  const { colors, radius, shadow } = useAppTheme();

  // Resolve background + text per tone
  const bg =
    tone === "info"    ? colors.surface  :
    tone === "success" ? colors.success  :
    tone === "warning" ? colors.warning  :
    /* error */          colors.error;

  // Info uses normal text; the others use white (they have coloured bg)
  const textColor = tone === "info" ? colors.text : colors.textInv;

  // Info gets a border; the others are solid
  const borderColor = tone === "info" ? colors.border : "transparent";

  return (
    <View
      style={[
        styles.toast,
        {
          backgroundColor: bg,
          borderColor,
          borderRadius: radius.full,
          ...shadow.md,
        },
      ]}
    >
      <Text style={styles.icon}>{TONE_ICON[tone]}</Text>
      <Text style={[styles.text, { color: textColor }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderWidth: 1,
  },
  icon: { fontSize: 14 },
  text: {
    fontFamily: FONTS.bodyMedium,   // ← DMSans_500Medium
    fontSize: 14,
    flexShrink: 1,
  },
});