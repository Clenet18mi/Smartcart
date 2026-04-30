import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";

import { tokens } from "@/theme/tokens";

export function AppHeader() {
  return (
    <View style={styles.wrap}>
      <View style={styles.brand}>
        <View style={styles.logo}><Text style={styles.logoText}>🛒</Text></View>
        <Text style={styles.title}>Smart<Text style={styles.titleAccent}>Cart</Text></Text>
      </View>
      <View style={styles.actions}>
        <Pressable style={styles.iconBtn}><Feather name="bell" size={16} color={tokens.colors.text2} /></Pressable>
        <Pressable style={styles.iconBtn}><Feather name="search" size={16} color={tokens.colors.text2} /></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: 44,
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: tokens.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 9, backgroundColor: tokens.colors.primary, alignItems: "center", justifyContent: "center" },
  logoText: { color: tokens.colors.textInv },
  title: { fontSize: 18, fontWeight: "800", color: tokens.colors.text },
  titleAccent: { color: tokens.colors.primary },
  actions: { flexDirection: "row", gap: 8 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: tokens.colors.surface3, alignItems: "center", justifyContent: "center" },
});
