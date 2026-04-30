import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";

/**
 * AppHeader
 *
 * FIX: was using `tokens.colors.*` (static light-mode values) for background,
 * border, text and logo colours – those never updated in dark mode.
 * Now every colour comes from `useAppTheme()` so the header reacts instantly
 * when the user switches theme.
 *
 * FIX: title now uses Syne_800ExtraBold (loaded in app/_layout.tsx).
 */
export function AppHeader() {
  const { colors, shadow, radius } = useAppTheme();

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          ...shadow.sm,
        },
      ]}
    >
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: colors.primary }]}>
          <Text style={styles.logoText}>🛒</Text>
        </View>
        <Text style={[styles.title, { color: colors.text }]}>
          Smart
          <Text style={{ color: colors.primary }}>Cart</Text>
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface3, borderRadius: radius.full },
          ]}
          hitSlop={8}
        >
          <Feather name="bell" size={16} color={colors.text2} />
        </Pressable>
        <Pressable
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface3, borderRadius: radius.full },
          ]}
          hitSlop={8}
        >
          <Feather name="search" size={16} color={colors.text2} />
        </Pressable>
      </View>
    </View>
  );
}

// Only layout/size constants live in StyleSheet – colours are always inline.
const styles = StyleSheet.create({
  wrap: {
    paddingTop: 44,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  logo: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { fontSize: 16 },
  title: {
    fontSize: 18,
    fontFamily: FONTS.displayBold,   // ← Syne_800ExtraBold
  },
  actions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
});