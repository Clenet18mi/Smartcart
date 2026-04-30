import { Pressable, StyleSheet, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { tokens } from "@/theme/tokens";

export function ToggleSwitch({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={() => onChange(!value)} style={[styles.track, { backgroundColor: value ? colors.primary : colors.surface3 }]} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={[styles.thumb, { backgroundColor: colors.surface }, value && styles.thumbOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 52, height: 32, borderRadius: 999, padding: 3, justifyContent: "center" },
  thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.colors.surface, transform: [{ translateX: 0 }] },
  thumbOn: { transform: [{ translateX: 20 }] },
});
