import { Pressable, StyleSheet, Text, View } from "react-native";

import { useAppTheme } from "@/theme/ThemeProvider";
import { tokens } from "@/theme/tokens";

export function SegmentedControl({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.surface3 }]}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Pressable key={option} onPress={() => onChange(option)} style={[styles.button, active && styles.buttonActive, active && { backgroundColor: colors.surface, ...tokens.shadow.sm }]}>
            <Text style={[styles.label, { color: active ? colors.primary : colors.text2 }]}>{option}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", borderRadius: tokens.radius.full, padding: 4, gap: 4 },
  button: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: tokens.radius.full },
  buttonActive: {},
  label: { fontWeight: "700" },
  labelActive: {},
});
