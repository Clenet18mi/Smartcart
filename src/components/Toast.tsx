import { StyleSheet, Text, View } from "react-native";

import { tokens } from "@/theme/tokens";

export function Toast({ message, tone = "info" }: { message: string; tone?: "info" | "success" | "warning" | "error" }) {
  return (
    <View style={[styles.toast, styles[tone]]}>
      <Text style={[styles.text, tone !== "info" && styles.textInv]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: tokens.radius.full, borderWidth: 1, borderColor: tokens.colors.border },
  info: { backgroundColor: tokens.colors.surface },
  success: { backgroundColor: tokens.colors.secondary },
  warning: { backgroundColor: tokens.colors.warning },
  error: { backgroundColor: tokens.colors.error },
  text: { color: tokens.colors.text, fontWeight: "600" },
  textInv: { color: tokens.colors.textInv },
});
