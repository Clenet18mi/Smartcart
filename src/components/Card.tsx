import { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { tokens } from "@/theme/tokens";

export function Card({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    padding: 16,
    ...tokens.shadow.sm,
  },
});
