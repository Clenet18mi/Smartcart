import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { tokens } from "@/theme/tokens";

export function ContextMenu({ visible, onClose, items, x, y }: { visible: boolean; onClose: () => void; items: { label: string; icon: string; danger?: boolean; onPress: () => void }[]; x: number; y: number }) {
  if (!visible) return null;
  return (
    <Modal transparent visible={visible} onRequestClose={onClose}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={[styles.menu, { top: y, left: x }]}>
        {items.map((item, i) => (
          <Pressable key={i} onPress={() => { item.onPress(); onClose(); }} style={styles.item}>
            <Text style={[styles.label, item.danger && styles.danger]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  menu: { position: 'absolute', backgroundColor: tokens.colors.surface, borderRadius: tokens.radius.md, padding: 4, width: 150, borderWidth: 1, borderColor: tokens.colors.border, ...tokens.shadow.md },
  item: { padding: 12 },
  label: { fontSize: 13, color: tokens.colors.text },
  danger: { color: tokens.colors.error },
});
