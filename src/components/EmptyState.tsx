import { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import { tokens } from "@/theme/tokens";

export function EmptyState({ children }: PropsWithChildren) {
  return <View style={styles.wrap}><Text style={styles.text}>{children}</Text></View>;
}

const styles = StyleSheet.create({
  wrap: { padding: 24, alignItems: "center", justifyContent: "center" },
  text: { color: tokens.colors.text2, textAlign: "center" },
});
