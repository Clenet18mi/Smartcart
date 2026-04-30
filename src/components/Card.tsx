import { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";

import { tokens } from "@/theme/tokens";

export function Card({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surface,
    borderRadius: tokens.radius.lg,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    padding: 16,
    ...tokens.shadow.sm,
  },
});
