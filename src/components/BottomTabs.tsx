import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { getUncheckedCountForActiveList } from "@/db/repositories/itemsRepository";
import { useEffect, useState } from "react";

const tabs = [
  { name: "lists", label: "Listes", icon: "☰" },
  { name: "recipes", label: "Recettes", icon: "▦" },
  { name: "calendar", label: "Calendrier", icon: "◌" },
  { name: "profile", label: "Profil", icon: "◉" },
];

export function BottomTabs({ state, descriptors, navigation }: any) {
  const theme = useAppTheme();
  const [uncheckedCount, setUncheckedCount] = useState(0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    const poll = async () => {
      try {
        const count = await getUncheckedCountForActiveList();
        setUncheckedCount(count);
      } catch {
        // ignore
      }
    };
    void poll();
    interval = setInterval(() => { void poll(); }, 2000);
    return () => clearInterval(interval);
  }, []);

  const styles = makeStyles(theme);

  return (
    <View style={styles.wrap}>
      {state.routes.map((route: { key: string; name: string }, index: number) => {
        const focused = state.index === index;
        const descriptor = descriptors[route.key];
        const tab = tabs.find((entry) => entry.name === route.name) ?? {
          label: descriptor.options.title ?? route.name,
          icon: "•",
        };
        const showBadge = route.name === "lists" && uncheckedCount > 0;
        return (
          <Pressable
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            style={[styles.tab, focused && styles.tabActive]}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: focused }}
            accessibilityHint={`Naviguer vers ${tab.label}`}
          >
            <View style={styles.iconWrap}>
              <Text style={[styles.icon, focused && styles.iconActive]}>{tab.icon}</Text>
              {showBadge && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{uncheckedCount > 99 ? "99+" : String(uncheckedCount)}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, focused && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function makeStyles(theme: ReturnType<typeof useAppTheme>) {
  const { colors } = theme;
  return StyleSheet.create({
    wrap: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingVertical: 10,
      paddingBottom: 16,
    },
    tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, opacity: 0.72 },
    tabActive: { opacity: 1 },
    iconWrap: { position: "relative" },
    icon: { fontSize: 18, color: colors.text2 },
    iconActive: { transform: [{ scale: 1.08 }], color: colors.primary },
    label: { fontSize: 12, color: colors.text2, fontWeight: "600" },
    labelActive: { color: colors.primary, fontWeight: "700" },
    badge: {
      position: "absolute",
      top: -6,
      right: -10,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: colors.error,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 3,
    },
    badgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  });
}