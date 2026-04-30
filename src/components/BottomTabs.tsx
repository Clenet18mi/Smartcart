import { Pressable, StyleSheet, Text, View } from "react-native";

import { tokens } from "@/theme/tokens";

const tabs = [
  { name: "lists", label: "Listes", icon: "☰" },
  { name: "recipes", label: "Recettes", icon: "▦" },
  { name: "calendar", label: "Calendrier", icon: "◌" },
  { name: "profile", label: "Profil", icon: "◉" },
];

export function BottomTabs({ state, descriptors, navigation }: any) {
  return (
    <View style={styles.wrap}>
      {state.routes.map((route: { key: string; name: string }, index: number) => {
        const focused = state.index === index;
        const descriptor = descriptors[route.key];
        const tab = tabs.find((entry) => entry.name === route.name) ?? { label: descriptor.options.title ?? route.name, icon: "•" };
        return (
          <Pressable
            key={route.key}
            onPress={() => navigation.navigate(route.name)}
            style={[styles.tab, focused && styles.tabActive]}
          >
            <Text style={[styles.icon, focused && styles.iconActive]}>{tab.icon}</Text>
            <Text style={[styles.label, focused && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", backgroundColor: tokens.colors.surface, borderTopWidth: 1, borderTopColor: tokens.colors.border, paddingVertical: 10 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, opacity: 0.72 },
  tabActive: { opacity: 1 },
  icon: { fontSize: 18 },
  iconActive: { transform: [{ scale: 1.05 }] },
  label: { fontSize: 12, color: tokens.colors.text2, fontWeight: "600" },
  labelActive: { color: tokens.colors.primary },
});
