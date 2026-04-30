import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { getFallbackActiveListId, setActiveListId } from "@/db/repositories/activeListRepository";
import { deleteItem, updateItem, clearCheckedItems } from "@/db/repositories/itemsCrud";
import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";

import { useItems } from "./useItems";
import { useLists } from "./useLists";

type ContextTarget = { id: string; name: string; quantity: string | null; unit: string | null };

export default function ListsScreen() {
  const theme = useAppTheme();
  const { colors, radius, shadow } = theme;
  const { showToast } = useFeedback();
  const { lists, addList } = useLists();
  const [selectedListId, setSelectedListId] = useState<string | undefined>(undefined);
  const [showAdd, setShowAdd] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditItem, setShowEditItem] = useState(false);
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null);
  const [newListName, setNewListName] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("");
  const [newItemUnit, setNewItemUnit] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Fruits");
  const [editName, setEditName] = useState("");
  const [editQty, setEditQty] = useState("");
  const [editUnit, setEditUnit] = useState("");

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

  const selectedList = useMemo(
    () => (selectedListId ? (lists.find((l) => l.id === selectedListId) ?? lists[0]) : lists[0]),
    [lists, selectedListId],
  );
  const activeListId = selectedList?.id;
  const { items, addItem, toggle, refresh } = useItems(activeListId);
  const remaining = useMemo(() => items.filter((i) => !i.checked).length, [items]);

  const listTabs = lists.map((l) => l.name);
  const selectedTab = selectedList?.name ?? listTabs[0] ?? "Semaine";

  async function submitList() {
    if (!newListName.trim()) return;
    await addList(newListName.trim());
    setNewListName("");
    setShowAdd(false);
    showToast("Liste créée", "success");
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
    setNewItemUnit("");
    setNewItemCategory("Fruits");
    setShowAddItem(false);
    showToast("Article ajouté", "success");
  }

  function openContext(item: ContextTarget) {
    setContextTarget(item);
    setShowContext(true);
  }

  function startEdit() {
    if (!contextTarget) return;
    setEditName(contextTarget.name);
    setEditQty(contextTarget.quantity ?? "");
    setEditUnit(contextTarget.unit ?? "");
    setShowContext(false);
    setShowEditItem(true);
  }

  async function submitEdit() {
    if (!contextTarget) return;
    await updateItem(contextTarget.id, {
      name: editName.trim() || contextTarget.name,
      quantity: editQty.trim() || null,
      unit: editUnit.trim() || null,
    });
    setShowEditItem(false);
    await refresh();
    showToast("Article modifié", "success");
  }

  function confirmDelete() {
    setShowContext(false);
    setShowDeleteConfirm(true);
  }

  async function doDelete() {
    if (!contextTarget) return;
    await deleteItem(contextTarget.id);
    setShowDeleteConfirm(false);
    setContextTarget(null);
    await refresh();
    showToast("Article supprimé", "info");
  }

  async function handleClearChecked() {
    if (!activeListId) return;
    await clearCheckedItems(activeListId);
    await refresh();
    showToast("Articles cochés supprimés", "info");
  }

  const styles = makeStyles(colors, radius, shadow);

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <SegmentedControl
          options={listTabs.length > 0 ? listTabs : ["Semaine"]}
          value={selectedTab}
          onChange={(value) => {
            const next = lists.find((l) => l.name === value);
            if (next) {
              setSelectedListId(next.id);
              void setActiveListId(next.id);
            }
          }}
        />

        <Card>
          <View style={styles.summary}>
            <View>
              <Text style={styles.count}>{remaining}</Text>
              <Text style={styles.countLabel}>articles restants</Text>
            </View>
            <View style={styles.summaryActions}>
              <Pressable style={styles.smallBtn} onPress={handleClearChecked}>
                <Text style={styles.smallBtnText}>Nettoyer</Text>
              </Pressable>
              <Pressable
                style={styles.smallBtn}
                onPress={() => showToast("Fonctionnalité à venir", "info")}
              >
                <Text style={styles.smallBtnText}>Partager</Text>
              </Pressable>
            </View>
          </View>
        </Card>

        <Card>
          {items.length === 0 ? (
            <EmptyState>Liste vide. Ajoute un article avec le bouton +.</EmptyState>
          ) : (
            <View style={{ gap: 2 }}>
              {items.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => void toggle(item.id, !item.checked)}
                  onLongPress={() =>
                    openContext({
                      id: item.id,
                      name: item.name,
                      quantity: item.quantity,
                      unit: item.unit,
                    })
                  }
                  style={[styles.itemRow, item.checked ? styles.itemRowChecked : undefined]}
                >
                  <View style={[styles.checkbox, item.checked && styles.checkboxChecked]}>
                    {item.checked ? <Text style={styles.checkmark}>✓</Text> : null}
                  </View>
                  <View style={styles.itemText}>
                    <View style={styles.itemHeader}>
                      <Text style={[styles.itemName, item.checked && styles.itemNameChecked]}>
                        {item.name}
                      </Text>
                      {item.category_label && (
                        <View style={[styles.badge, { backgroundColor: item.category_color || "#DDD" }]}>
                          <Text style={styles.badgeText}>
                            {item.category_icon} {item.category_label}
                          </Text>
                        </View>
                      )}
                    </View>
                    {(item.quantity || item.unit) ? (
                      <Text style={styles.itemMeta}>
                        {item.quantity ?? ""} {item.unit ?? ""}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    onPress={() =>
                      openContext({
                        id: item.id,
                        name: item.name,
                        quantity: item.quantity,
                        unit: item.unit,
                      })
                    }
                    hitSlop={8}
                    style={styles.moreBtn}
                  >
                    <Text style={styles.moreBtnText}>•••</Text>
                  </Pressable>
                </Pressable>
              ))}
            </View>
          )}
        </Card>

        <Pressable style={styles.addListBtn} onPress={() => setShowAdd(true)}>
          <Text style={styles.addListText}>+ Nouvelle liste</Text>
        </Pressable>
      </ScrollView>

      {/* FAB */}
      <Pressable style={styles.fab} onPress={() => setShowAddItem(true)}>
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      {/* Modal: New List */}
      <Modal visible={showAdd} transparent animationType="fade" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouvelle liste</Text>
            <TextInput
              value={newListName}
              onChangeText={setNewListName}
              placeholder="Ex : Courses semaine"
              style={styles.modalInput}
              placeholderTextColor={colors.text3}
              autoFocus
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAdd(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={submitList} style={styles.modalPrimary}>
                <Text style={styles.modalPrimaryText}>Créer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Add Item */}
      <Modal visible={showAddItem} transparent animationType="fade" onRequestClose={() => setShowAddItem(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Ajouter un article</Text>
            <TextInput
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Ex : Tomates cerise"
              style={styles.modalInput}
              placeholderTextColor={colors.text3}
              autoFocus
            />
            <View style={styles.modalRow}>
              <TextInput
                value={newItemQty}
                onChangeText={setNewItemQty}
                placeholder="Qté"
                keyboardType="numeric"
                style={[styles.modalInput, styles.modalHalf]}
                placeholderTextColor={colors.text3}
              />
              <TextInput
                value={newItemUnit}
                onChangeText={setNewItemUnit}
                placeholder="Unité (kg, L…)"
                style={[styles.modalInput, styles.modalHalf]}
                placeholderTextColor={colors.text3}
              />
            </View>
            <TextInput
              value={newItemCategory}
              onChangeText={setNewItemCategory}
              placeholder="Catégorie"
              style={styles.modalInput}
              placeholderTextColor={colors.text3}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAddItem(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={submitItem} style={styles.modalPrimary}>
                <Text style={styles.modalPrimaryText}>Ajouter</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Context Menu */}
      <Modal visible={showContext} transparent animationType="fade" onRequestClose={() => setShowContext(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowContext(false)}>
          <View style={styles.contextCard}>
            <Text style={styles.contextTitle}>{contextTarget?.name}</Text>
            <Pressable style={styles.contextItem} onPress={startEdit}>
              <Text style={styles.contextItemText}>✏️ Modifier</Text>
            </Pressable>
            <View style={styles.contextDivider} />
            <Pressable style={styles.contextItem} onPress={confirmDelete}>
              <Text style={[styles.contextItemText, { color: colors.error }]}>🗑️ Supprimer</Text>
            </Pressable>
            <View style={styles.contextDivider} />
            <Pressable style={styles.contextItem} onPress={() => setShowContext(false)}>
              <Text style={[styles.contextItemText, { color: colors.text2 }]}>Annuler</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Modal: Edit Item */}
      <Modal visible={showEditItem} transparent animationType="fade" onRequestClose={() => setShowEditItem(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Modifier l'article</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Nom"
              style={styles.modalInput}
              placeholderTextColor={colors.text3}
              autoFocus
            />
            <View style={styles.modalRow}>
              <TextInput
                value={editQty}
                onChangeText={setEditQty}
                placeholder="Qté"
                keyboardType="numeric"
                style={[styles.modalInput, styles.modalHalf]}
                placeholderTextColor={colors.text3}
              />
              <TextInput
                value={editUnit}
                onChangeText={setEditUnit}
                placeholder="Unité"
                style={[styles.modalInput, styles.modalHalf]}
                placeholderTextColor={colors.text3}
              />
            </View>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowEditItem(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={submitEdit} style={styles.modalPrimary}>
                <Text style={styles.modalPrimaryText}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal: Delete Confirmation */}
      <Modal visible={showDeleteConfirm} transparent animationType="fade" onRequestClose={() => setShowDeleteConfirm(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Supprimer l'article ?</Text>
            <Text style={styles.modalDesc}>
              « {contextTarget?.name} » sera définitivement supprimé de la liste.
            </Text>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowDeleteConfirm(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={doDelete} style={styles.modalDanger}>
                <Text style={styles.modalPrimaryText}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function makeStyles(
  colors: ReturnType<typeof useAppTheme>["colors"],
  radius: ReturnType<typeof useAppTheme>["radius"],
  shadow: ReturnType<typeof useAppTheme>["shadow"],
) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.bg },
    content: { padding: 16, gap: 16, paddingBottom: 110 },
    summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    count: { fontSize: 40, fontWeight: "800", color: colors.text, fontFamily: FONTS.displayBold },
    countLabel: { color: colors.text2, marginTop: 2, fontSize: 13, fontFamily: FONTS.body },
    summaryActions: { flexDirection: "row", gap: 8 },
    smallBtn: {
      backgroundColor: colors.surface3,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.full,
    },
    smallBtnText: { color: colors.text, fontWeight: "700", fontSize: 13, fontFamily: FONTS.bodySemi },
    itemRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemRowChecked: { opacity: 0.55 },
    checkbox: {
      width: 24,
      height: 24,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface2,
    },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    checkmark: { color: "#fff", fontSize: 12, fontWeight: "800", fontFamily: FONTS.displayBold },
    itemText: { flex: 1 },
    itemHeader: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
    itemName: { color: colors.text, fontWeight: "700", fontSize: 15, fontFamily: FONTS.bodySemi },
    itemNameChecked: { textDecorationLine: "line-through", color: colors.text2 },
    itemMeta: { color: colors.text2, fontSize: 12, marginTop: 3, fontFamily: FONTS.body },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      justifyContent: "center",
    },
    badgeText: { color: "#fff", fontSize: 11, fontWeight: "600", fontFamily: FONTS.bodyMedium },
    moreBtn: { paddingHorizontal: 8, paddingVertical: 4 },
    moreBtnText: { color: colors.text3, fontWeight: "700", fontSize: 11, letterSpacing: 1, fontFamily: FONTS.bodySemi },
    addListBtn: {
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      paddingVertical: 12,
      alignItems: "center",
    },
    addListText: { color: colors.text2, fontWeight: "700", fontFamily: FONTS.bodySemi },
    fab: {
      position: "absolute",
      right: 20,
      bottom: 90,
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      ...shadow.md,
    },
    fabText: { color: "#fff", fontSize: 30, lineHeight: 30, fontWeight: "800", fontFamily: FONTS.displayBold },
    modalBackdrop: {
      flex: 1,
      backgroundColor: "rgba(10,37,64,0.4)",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    },
    modalCard: {
      width: "100%",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: 20,
      gap: 12,
      ...shadow.md,
    },
    modalTitle: { fontSize: 18, fontWeight: "800", color: colors.text, fontFamily: FONTS.displayBold },
    modalDesc: { color: colors.text2, lineHeight: 20, fontFamily: FONTS.body },
    modalInput: {
      minHeight: 48,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 14,
      color: colors.text,
      fontSize: 15,
      fontFamily: FONTS.body,
    },
    modalRow: { flexDirection: "row", gap: 10 },
    modalHalf: { flex: 1 },
    modalActions: { flexDirection: "row", gap: 10, marginTop: 4 },
    modalSecondary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      alignItems: "center",
    },
    modalSecondaryText: { color: colors.text, fontWeight: "800", fontFamily: FONTS.displaySemi },
    modalPrimary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    modalDanger: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.error,
      alignItems: "center",
    },
    modalPrimaryText: { color: "#fff", fontWeight: "800", fontFamily: FONTS.displaySemi },
    contextCard: {
      width: "90%",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      overflow: "hidden",
      ...shadow.md,
    },
    contextTitle: {
      padding: 16,
      fontWeight: "800",
      color: colors.text,
      fontSize: 15,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      fontFamily: FONTS.displaySemi,
    },
    contextItem: { paddingVertical: 16, paddingHorizontal: 16 },
    contextItemText: { color: colors.text, fontWeight: "700", fontSize: 15, fontFamily: FONTS.bodySemi },
    contextDivider: { height: 1, backgroundColor: colors.border },
  });
}
