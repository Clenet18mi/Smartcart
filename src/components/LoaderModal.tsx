import { Modal, StyleSheet, Text, View } from "react-native";

import { tokens } from "@/theme/tokens";

export function LoaderModal({ visible, title, subtitle }: { visible: boolean; title: string; subtitle?: string }) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => undefined}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.spinner} />
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,37,64,0.45)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 320, backgroundColor: tokens.colors.surface, borderRadius: tokens.radius.lg, padding: 24, alignItems: "center", gap: 10 },
  spinner: { width: 44, height: 44, borderRadius: 22, borderWidth: 4, borderColor: tokens.colors.surface3, borderTopColor: tokens.colors.primary },
  title: { fontSize: 16, fontWeight: "800", color: tokens.colors.text, textAlign: "center" },
  subtitle: { color: tokens.colors.text2, textAlign: "center" },
});
