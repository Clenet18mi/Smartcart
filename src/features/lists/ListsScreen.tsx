import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { SegmentedControl } from "@/components/SegmentedControl";
import { ToggleSwitch } from "@/components/ToggleSwitch";
import { getFallbackActiveListId, setActiveListId } from "@/db/repositories/activeListRepository";
import { tokens } from "@/theme/tokens";

import { useItems } from "./useItems";
import { useLists } from "./useLists";

export default function ListsScreen() {
  const { lists, addList } = useLists();
  const [selectedListId, setSelectedListId] = useState<string | undefined>(undefined);
  const [showAdd, setShowAdd] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("");
  const [newItemUnit, setNewItemUnit] = useState("pcs");
  const [newItemCategory, setNewItemCategory] = useState("Fruits");

  useEffect(() => {
    void (async () => {
      const fallback = await getFallbackActiveListId();
      if (fallback) {
        setSelectedListId(fallback);
        await setActiveListId(fallback);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedListId && lists[0]) {
      setSelectedListId(lists[0].id);
      void setActiveListId(lists[0].id);
    }
  }, [lists, selectedListId]);

  const selectedList = useMemo(() => selectedListId ? lists.find((list) => list.id === selectedListId) ?? lists[0] : lists[0], [lists, selectedListId]);
  const activeListId = selectedList?.id;
  const { items, addItem, toggle } = useItems(activeListId);
  const remaining = useMemo(() => items.filter((item) => !item.checked).length, [items]);

  const listTabs = lists.map((list) => list.name);
  const selectedTab = selectedList?.name ?? listTabs[0] ?? "Semaine";

  async function submitList() {
    if (!newListName.trim()) return;
    await addList(newListName.trim());
    setNewListName("");
    setShowAdd(false);
  }

  async function submitItem() {
    if (!newItemName.trim()) return;
    await addItem({
      name: newItemName.trim(),
      quantity: newItemQty.trim() || undefined,
      unit: newItemUnit.trim() || undefined,
    });
    setNewItemName("");
    setNewItemQty("");
    setNewItemUnit("pcs");
    setNewItemCategory("Fruits");
    setShowAddItem(false);
  }

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <SegmentedControl
          options={listTabs.length > 0 ? listTabs : ["Semaine"]}
          value={selectedTab}
          onChange={(value) => {
            const next = lists.find((list) => list.name === value);
            if (next) setSelectedListId(next.id);
          }}
        />

        <Card>
          <View style={styles.summary}>
            <View>
              <Text style={styles.count}>{remaining}</Text>
              <Text style={styles.countLabel}>articles restants</Text>
            </View>
            <View style={styles.summaryActions}>
              <Pressable style={styles.smallBtn}><Text style={styles.smallBtnText}>Partager</Text></Pressable>
              <Pressable style={styles.smallBtn}><Text style={styles.smallBtnText}>Nettoyer</Text></Pressable>
            </View>
          </View>
        </Card>

        <Card>
          {items.length === 0 ? (
            <EmptyState>Liste vide. Ajoute un article avec le bouton +.</EmptyState>
          ) : (
            <View style={{ gap: 10 }}>
              {items.map((item) => (
                <Pressable key={item.id} onPress={() => toggle(item.id, !item.checked)} style={[styles.itemRow, item.checked ? styles.itemRowChecked : undefined]}>
                  <View style={styles.itemText}>
                    <Text style={[styles.itemName, item.checked ? styles.itemNameChecked : undefined]}>{item.name}</Text>
                    <Text style={styles.itemMeta}>{item.quantity ?? ""} {item.unit ?? ""}</Text>
                  </View>
                  <ToggleSwitch value={Boolean(item.checked)} onChange={(value) => toggle(item.id, value)} />
                </Pressable>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      <Pressable style={styles.fab} onPress={() => setShowAddItem(true)}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <Modal visible={showAdd} transparent animationType="fade" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouvelle liste</Text>
            <TextInput value={newListName} onChangeText={setNewListName} placeholder="Ex : Courses semaine" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAdd(false)} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Annuler</Text></Pressable>
              <Pressable onPress={submitList} style={styles.modalPrimary}><Text style={styles.modalPrimaryText}>Créer</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showAddItem} transparent animationType="fade" onRequestClose={() => setShowAddItem(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ajouter un article</Text>
            <TextInput value={newItemName} onChangeText={setNewItemName} placeholder="Ex : Tomates cerise" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
            <View style={styles.modalRow}>
              <TextInput value={newItemQty} onChangeText={setNewItemQty} placeholder="Qté" keyboardType="numeric" style={[styles.modalInput, styles.modalHalf]} placeholderTextColor={tokens.colors.text3} />
              <TextInput value={newItemUnit} onChangeText={setNewItemUnit} placeholder="Unité" style={[styles.modalInput, styles.modalHalf]} placeholderTextColor={tokens.colors.text3} />
            </View>
            <TextInput value={newItemCategory} onChangeText={setNewItemCategory} placeholder="Catégorie" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAddItem(false)} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Annuler</Text></Pressable>
              <Pressable onPress={submitItem} style={styles.modalPrimary}><Text style={styles.modalPrimaryText}>Ajouter</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 100 },
  summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  count: { fontSize: 36, fontWeight: "800", color: tokens.colors.text },
  countLabel: { color: tokens.colors.text2, marginTop: 2 },
  summaryActions: { gap: 8 },
  smallBtn: { backgroundColor: tokens.colors.surface3, paddingHorizontal: 12, paddingVertical: 8, borderRadius: tokens.radius.full },
  smallBtnText: { color: tokens.colors.text, fontWeight: "700" },
  itemRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingVertical: 8 },
  itemRowChecked: { opacity: 0.6 },
  itemText: { flex: 1 },
  itemName: { color: tokens.colors.text, fontWeight: "700", fontSize: 15 },
  itemNameChecked: { textDecorationLine: "line-through" },
  itemMeta: { color: tokens.colors.text2, fontSize: 12, marginTop: 4 },
  fab: { position: "absolute", right: 20, bottom: 90, width: 56, height: 56, borderRadius: 28, backgroundColor: tokens.colors.primary, alignItems: "center", justifyContent: "center", ...tokens.shadow.md },
  fabText: { color: tokens.colors.textInv, fontSize: 28, lineHeight: 28, fontWeight: "800" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(10,37,64,0.35)", alignItems: "center", justifyContent: "center", padding: 20 },
  modalCard: { width: "100%", backgroundColor: tokens.colors.surface, borderRadius: tokens.radius.lg, padding: 16, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: "800", color: tokens.colors.text },
  modalInput: { minHeight: 48, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface2, paddingHorizontal: 14, color: tokens.colors.text },
  modalRow: { flexDirection: "row", gap: 10 },
  modalHalf: { flex: 1 },
  modalActions: { flexDirection: "row", gap: 10 },
  modalSecondary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, alignItems: "center" },
  modalSecondaryText: { color: tokens.colors.text, fontWeight: "800" },
  modalPrimary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.primary, alignItems: "center" },
  modalPrimaryText: { color: tokens.colors.textInv, fontWeight: "800" },
});
