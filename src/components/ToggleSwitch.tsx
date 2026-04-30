import { Pressable, StyleSheet, View } from "react-native";

import { tokens } from "@/theme/tokens";

export function ToggleSwitch({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!value)} style={[styles.track, value && styles.trackOn]} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={[styles.thumb, value && styles.thumbOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 52, height: 32, borderRadius: 999, backgroundColor: tokens.colors.surface3, padding: 3, justifyContent: "center" },
  trackOn: { backgroundColor: tokens.colors.primary },
  thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.colors.surface, transform: [{ translateX: 0 }] },
  thumbOn: { transform: [{ translateX: 20 }] },
});
