import { PropsWithChildren } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";

type CardProps = PropsWithChildren<{
  /**
   * Extra styles applied to the card container.
   * Use this to override padding, margin, or background colour from the call site.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * 'elevated' (default) – white/surface background with shadow.
   * 'tinted'             – surface2 background, no shadow, lighter feel.
   * 'ghost'              – transparent background, border only.
   */
  variant?: "elevated" | "tinted" | "ghost";
}>;

/**
 * Card
 *
 * FIX: previously spread `...tokens.shadow.sm` (static `shadowColor: "#0A2540"`)
 * directly from the static tokens object, ignoring the live theme value.
 * Now shadow is sourced from `useAppTheme()` so it adapts to dark mode.
 *
 * FIX: added `variant` prop and optional `style` pass-through so callers
 * (e.g. ListsScreen summary card) can customise appearance without wrappers.
 */
export function Card({ children, style, variant = "elevated" }: CardProps) {
  const { colors, radius, shadow } = useAppTheme();

  const bg =
    variant === "elevated" ? colors.surface  :
    variant === "tinted"   ? colors.surface2 :
    /* ghost */               "transparent";

  const cardShadow = variant === "elevated" ? shadow.sm : {};

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: bg,
          borderColor: colors.border,
          borderRadius: radius.lg,
          ...cardShadow,           // ← dynamic, from live theme
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    padding: 16,
    overflow: "hidden",
  },
});