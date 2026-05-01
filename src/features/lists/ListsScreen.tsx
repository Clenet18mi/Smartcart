/**
 * ListsScreen.tsx
 *
 * Nouvelles fonctionnalités ajoutées (par rapport à la version précédente) :
 *  - Catégorisation IA automatique à l'ajout d'un article (appel Gemini si
 *    clé présente, cache du résultat via categoryCache.ts).
 *  - Picker de membre (assignation `profile_id`) dans les modals Ajouter et
 *    Modifier.
 *  - Option « Assigner » dans le menu contextuel (…).
 *  - Modal NoApiKeyModal affiché quand l'IA est sollicitée sans clé.
 *  - Indicateur de chargement IA (spinner inline sur le bouton Ajouter).
 */

import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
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
import { NoApiKeyModal } from "@/components/NoApiKeyModal";
import { SegmentedControl } from "@/components/SegmentedControl";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { getFallbackActiveListId, setActiveListId } from "@/db/repositories/activeListRepository";
import { deleteItem, updateItem, clearCheckedItems } from "@/db/repositories/itemsCrud";
import { useAutoCategory } from "@/features/ai/useAutoCategory";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { useProfiles } from "@/features/profiles/useProfiles";
import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";

import { useItems } from "./useItems";
import { useLists } from "./useLists";

// ─── Types ────────────────────────────────────────────────────────────────────

type ContextTarget = {
  id: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  profileId: string | null;
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ListsScreen() {
  const theme = useAppTheme();
  const { colors, radius, shadow } = theme;
  const { showToast } = useFeedback();

  // Lists
  const { lists, addList } = useLists();
  const [selectedListId, setSelectedListId] = useState<string | undefined>(undefined);

  // Profiles
  const { profiles, activeProfileId } = useProfiles();

  // AI
  const { key, status } = useGeminiKey();
  const aiEnabled = status === "valid" && Boolean(key.trim());
  const { resolveCategoryId } = useAutoCategory(key, aiEnabled);

  // Modal visibility
  const [showAdd, setShowAdd] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showEditItem, setShowEditItem] = useState(false);
  const [showAssign, setShowAssign] = useState(false);
  const [showNoApiKey, setShowNoApiKey] = useState(false);

  // Context target
  const [contextTarget, setContextTarget] = useState<ContextTarget | null>(null);

  // New list form
  const [newListName, setNewListName] = useState("");

  // Add item form
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("");
  const [newItemUnit, setNewItemUnit] = useState("");
  const [newItemProfileId, setNewItemProfileId] = useState<string | null>(null);
  const [addingItem, setAddingItem] = useState(false); // AI loading indicator

  // Edit item form
  const [editName, setEditName] = useState("");
  const [editQty, setEditQty] = useState("");
  const [editUnit, setEditUnit] = useState("");
  const [editProfileId, setEditProfileId] = useState<string | null>(null);

  // ── Initialise active list ──────────────────────────────────────────────────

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

  // Pre-select active profile when opening add modal
  useEffect(() => {
    if (showAddItem) {
      setNewItemProfileId(activeProfileId);
    }
  }, [showAddItem, activeProfileId]);

  // ── Derived state ───────────────────────────────────────────────────────────

  const selectedList = useMemo(
    () => (selectedListId ? (lists.find((l) => l.id === selectedListId) ?? lists[0]) : lists[0]),
    [lists, selectedListId],
  );
  const activeListId = selectedList?.id;
  const { items, addItem, toggle, refresh } = useItems(activeListId);
  const remaining = useMemo(() => items.filter((i) => !i.checked).length, [items]);

  const listTabs = lists.map((l) => l.name);
  const selectedTab = selectedList?.name ?? listTabs[0] ?? "Semaine";

  // ── Handlers ───────────────────────────────────────────────────────────────

  async function submitList() {
    if (!newListName.trim()) return;
    await addList(newListName.trim());
    setNewListName("");
    setShowAdd(false);
    showToast("Liste créée", "success");
  }

  async function submitItem() {
    const name = newItemName.trim();
    if (!name) return;
    setAddingItem(true);
    try {
      // Resolve category via AI (non-blocking if no key)
      const categoryId = await resolveCategoryId(name);

      await addItem({
        name,
        quantity: newItemQty.trim() || undefined,
        unit: newItemUnit.trim() || undefined,
        categoryId: categoryId ?? null,
        profileId: newItemProfileId ?? null,
      });

      // Reset form
      setNewItemName("");
      setNewItemQty("");
      setNewItemUnit("");
      setNewItemProfileId(null);
      setShowAddItem(false);
      showToast(
        aiEnabled && categoryId ? "Article ajouté et catégorisé ✨" : "Article ajouté",
        "success",
      );
    } finally {
      setAddingItem(false);
    }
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
    setEditProfileId(contextTarget.profileId);
    setShowContext(false);
    setShowEditItem(true);
  }

  function startAssign() {
    setShowContext(false);
    setShowAssign(true);
  }

  async function submitEdit() {
    if (!contextTarget) return;
    await updateItem(contextTarget.id, {
      name: editName.trim() || contextTarget.name,
      quantity: editQty.trim() || null,
      unit: editUnit.trim() || null,
      profileId: editProfileId ?? null,
    });
    setShowEditItem(false);
    await refresh();
    showToast("Article modifié", "success");
  }

  async function submitAssign(profileId: string | null) {
    if (!contextTarget) return;
    await updateItem(contextTarget.id, { profileId });
    setShowAssign(false);
    await refresh();
    const profileName = profiles.find((p) => p.id === profileId)?.name ?? "personne";
    showToast(profileId ? `Assigné à ${profileName}` : "Assignation retirée", "success");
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

  // Helper: avatar for a profile id
  function profileAvatar(profileId: string | null) {
    if (!profileId) return null;
    return profiles.find((p) => p.id === profileId)?.avatar ?? null;
  }

  // ── Styles ─────────────────────────────────────────────────────────────────

  const styles = makeStyles(colors, radius, shadow);

  // ── Render ─────────────────────────────────────────────────────────────────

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
              <Pressable
                style={styles.smallBtn}
                onPress={handleClearChecked}
                accessibilityLabel="Supprimer les articles cochés"
                accessibilityRole="button"
              >
                <Text style={styles.smallBtnText}>Nettoyer</Text>
              </Pressable>
              <Pressable
                style={styles.smallBtn}
                onPress={() => showToast("Fonctionnalité à venir", "info")}
                accessibilityLabel="Partager la liste"
                accessibilityRole="button"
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
                      profileId: item.profile_id,
                    })
                  }
                  style={[styles.itemRow, item.checked ? styles.itemRowChecked : undefined]}
                  accessibilityLabel={`${item.name}${item.quantity ? `, ${item.quantity}${item.unit ? " " + item.unit : ""}` : ""}${item.checked ? ", coché" : ""}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.checked }}
                  accessibilityHint="Appuyer pour cocher, maintenir pour les options"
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
                        <View
                          style={[
                            styles.badge,
                            { backgroundColor: item.category_color || "#DDD" },
                          ]}
                        >
                          <Text style={styles.badgeText}>
                            {item.category_icon} {item.category_label}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.itemMeta}>
                      {(item.quantity || item.unit) ? (
                        <Text style={styles.itemMetaText}>
                          {item.quantity ?? ""} {item.unit ?? ""}
                        </Text>
                      ) : null}
                      {item.profile_id ? (
                        <Text style={styles.profileTag}>
                          {profileAvatar(item.profile_id)}{" "}
                          {profiles.find((p) => p.id === item.profile_id)?.name ?? ""}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <Pressable
                    onPress={() =>
                      openContext({
                        id: item.id,
                        name: item.name,
                        quantity: item.quantity,
                        unit: item.unit,
                        profileId: item.profile_id,
                      })
                    }
                    hitSlop={8}
                    style={styles.moreBtn}
                    accessibilityLabel={`Options pour ${item.name}`}
                    accessibilityRole="button"
                  >
                    <Text style={styles.moreBtnText}>•••</Text>
                  </Pressable>
                </Pressable>
              ))}
            </View>
          )}
        </Card>

        <Pressable
          style={styles.addListBtn}
          onPress={() => setShowAdd(true)}
          accessibilityLabel="Créer une nouvelle liste"
          accessibilityRole="button"
        >
          <Text style={styles.addListText}>+ Nouvelle liste</Text>
        </Pressable>
      </ScrollView>

      {/* FAB */}
      <Pressable
        style={styles.fab}
        onPress={() => setShowAddItem(true)}
        accessibilityLabel="Ajouter un article"
        accessibilityRole="button"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      {/* ── Modal: New List ──────────────────────────────────────────────── */}
      <Modal
        visible={showAdd}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAdd(false)}
      >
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

      {/* ── Modal: Add Item ──────────────────────────────────────────────── */}
      <Modal
        visible={showAddItem}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddItem(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTitleRow}>
              <Text style={styles.modalTitle}>Ajouter un article</Text>
              {aiEnabled ? (
                <View style={styles.aiChip}>
                  <Text style={styles.aiChipText}>✨ IA</Text>
                </View>
              ) : (
                <Pressable onPress={() => setShowNoApiKey(true)} style={styles.aiChipOff}>
                  <Text style={styles.aiChipOffText}>IA désactivée</Text>
                </Pressable>
              )}
            </View>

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

            {/* Member assignment */}
            {profiles.length > 0 && (
              <View style={styles.profilePickerWrap}>
                <Text style={styles.profilePickerLabel}>Assigner à</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.profilePickerScroll}>
                  <Pressable
                    style={[
                      styles.profileChip,
                      newItemProfileId === null && styles.profileChipActive,
                    ]}
                    onPress={() => setNewItemProfileId(null)}
                  >
                    <Text style={styles.profileChipAvatar}>—</Text>
                    <Text style={styles.profileChipName}>Tous</Text>
                  </Pressable>
                  {profiles.map((p) => (
                    <Pressable
                      key={p.id}
                      style={[
                        styles.profileChip,
                        newItemProfileId === p.id && styles.profileChipActive,
                      ]}
                      onPress={() => setNewItemProfileId(p.id)}
                    >
                      <Text style={styles.profileChipAvatar}>{p.avatar}</Text>
                      <Text style={styles.profileChipName}>{p.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => { setShowAddItem(false); }}
                style={styles.modalSecondary}
                disabled={addingItem}
              >
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={submitItem}
                style={[styles.modalPrimary, addingItem && { opacity: 0.75 }]}
                disabled={addingItem}
              >
                {addingItem ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalPrimaryText}>Ajouter</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Context Menu ──────────────────────────────────────────── */}
      <Modal
        visible={showContext}
        transparent
        animationType="fade"
        onRequestClose={() => setShowContext(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowContext(false)}>
          <View style={styles.contextCard}>
            <Text style={styles.contextTitle}>{contextTarget?.name}</Text>
            <Pressable style={styles.contextItem} onPress={startEdit} accessibilityLabel="Modifier l'article" accessibilityRole="button">
              <Text style={styles.contextItemText}>✏️ Modifier</Text>
            </Pressable>
            <View style={styles.contextDivider} />
            <Pressable style={styles.contextItem} onPress={startAssign} accessibilityLabel="Assigner à un membre" accessibilityRole="button">
              <Text style={styles.contextItemText}>👤 Assigner</Text>
            </Pressable>
            <View style={styles.contextDivider} />
            <Pressable style={styles.contextItem} onPress={confirmDelete} accessibilityLabel="Supprimer l'article" accessibilityRole="button">
              <Text style={[styles.contextItemText, { color: colors.error }]}>🗑️ Supprimer</Text>
            </Pressable>
            <View style={styles.contextDivider} />
            <Pressable style={styles.contextItem} onPress={() => setShowContext(false)} accessibilityLabel="Annuler" accessibilityRole="button">
              <Text style={[styles.contextItemText, { color: colors.text2 }]}>Annuler</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* ── Modal: Edit Item ─────────────────────────────────────────────── */}
      <Modal
        visible={showEditItem}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEditItem(false)}
      >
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

            {/* Member assignment in edit */}
            {profiles.length > 0 && (
              <View style={styles.profilePickerWrap}>
                <Text style={styles.profilePickerLabel}>Assigner à</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.profilePickerScroll}>
                  <Pressable
                    style={[
                      styles.profileChip,
                      editProfileId === null && styles.profileChipActive,
                    ]}
                    onPress={() => setEditProfileId(null)}
                  >
                    <Text style={styles.profileChipAvatar}>—</Text>
                    <Text style={styles.profileChipName}>Tous</Text>
                  </Pressable>
                  {profiles.map((p) => (
                    <Pressable
                      key={p.id}
                      style={[
                        styles.profileChip,
                        editProfileId === p.id && styles.profileChipActive,
                      ]}
                      onPress={() => setEditProfileId(p.id)}
                    >
                      <Text style={styles.profileChipAvatar}>{p.avatar}</Text>
                      <Text style={styles.profileChipName}>{p.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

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

      {/* ── Modal: Assign ────────────────────────────────────────────────── */}
      <Modal
        visible={showAssign}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAssign(false)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setShowAssign(false)}>
          <View style={styles.contextCard}>
            <Text style={styles.contextTitle}>Assigner « {contextTarget?.name} »</Text>
            <Pressable style={styles.contextItem} onPress={() => void submitAssign(null)}>
              <Text style={styles.contextItemText}>— Aucun membre</Text>
            </Pressable>
            {profiles.map((p) => (
              <View key={p.id}>
                <View style={styles.contextDivider} />
                <Pressable
                  style={[
                    styles.contextItem,
                    contextTarget?.profileId === p.id && { backgroundColor: colors.primary + "18" },
                  ]}
                  onPress={() => void submitAssign(p.id)}
                >
                  <Text style={styles.contextItemText}>
                    {p.avatar} {p.name}
                    {contextTarget?.profileId === p.id ? " ✓" : ""}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* ── Modal: Delete Confirmation ───────────────────────────────────── */}
      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Supprimer l'article ?</Text>
            <Text style={styles.modalDesc}>
              « {contextTarget?.name} » sera définitivement supprimé de la liste.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setShowDeleteConfirm(false)}
                style={styles.modalSecondary}
              >
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={doDelete} style={styles.modalDanger}>
                <Text style={styles.modalPrimaryText}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: No API Key ────────────────────────────────────────────── */}
      <NoApiKeyModal visible={showNoApiKey} onClose={() => setShowNoApiKey(false)} />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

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
    // Item row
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
    itemMeta: { flexDirection: "row", gap: 8, alignItems: "center", marginTop: 3, flexWrap: "wrap" },
    itemMetaText: { color: colors.text2, fontSize: 12, fontFamily: FONTS.body },
    profileTag: { color: colors.text3, fontSize: 11, fontFamily: FONTS.body },
    badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    badgeText: { color: "#fff", fontSize: 11, fontWeight: "600", fontFamily: FONTS.bodyMedium },
    moreBtn: { paddingHorizontal: 8, paddingVertical: 4 },
    moreBtnText: { color: colors.text3, fontWeight: "700", fontSize: 11, letterSpacing: 1, fontFamily: FONTS.bodySemi },
    // Add list button
    addListBtn: {
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      paddingVertical: 12,
      alignItems: "center",
    },
    addListText: { color: colors.text2, fontWeight: "700", fontFamily: FONTS.bodySemi },
    // FAB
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
    // Modals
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
    modalTitleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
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
    // Context menu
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
    // AI badge
    aiChip: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
      backgroundColor: colors.primary + "22",
    },
    aiChipText: { color: colors.primary, fontSize: 12, fontWeight: "700", fontFamily: FONTS.bodySemi },
    aiChipOff: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
      backgroundColor: colors.warning + "22",
    },
    aiChipOffText: { color: colors.warning, fontSize: 12, fontWeight: "700", fontFamily: FONTS.bodySemi },
    // Profile picker in modal
    profilePickerWrap: { gap: 8 },
    profilePickerLabel: { color: colors.text2, fontSize: 13, fontWeight: "700", fontFamily: FONTS.bodySemi },
    profilePickerScroll: { flexDirection: "row" },
    profileChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      marginRight: 8,
      borderWidth: 2,
      borderColor: "transparent",
    },
    profileChipActive: { borderColor: colors.primary, backgroundColor: colors.primary + "18" },
    profileChipAvatar: { fontSize: 16 },
    profileChipName: { color: colors.text, fontSize: 13, fontWeight: "700", fontFamily: FONTS.bodySemi },
  });
}