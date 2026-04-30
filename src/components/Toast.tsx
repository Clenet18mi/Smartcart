import { StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { tokens } from "@/theme/tokens";

export function Toast({ message, tone = "info" }: { message: string; tone?: "info" | "success" | "warning" | "error" }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.toast, { borderColor: colors.border, backgroundColor: tone === "info" ? colors.surface : tone === "success" ? colors.secondary : tone === "warning" ? colors.warning : colors.error }]}>
      <Text style={[styles.text, tone !== "info" && styles.textInv]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: tokens.radius.full, borderWidth: 1 },
  text: { color: tokens.colors.text, fontWeight: "600" },
  textInv: { color: tokens.colors.textInv },
});
