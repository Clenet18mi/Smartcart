import { useMemo, useState } from "react";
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
import { Calendar } from "react-native-calendars";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { addIngredientToList } from "@/db/repositories/itemsCrud";
import { createList } from "@/db/repositories/listsCrud";
import { getLists } from "@/db/repositories/listsRepository";
import { createMealPlan, deleteMealPlan } from "@/db/repositories/mealPlansCrud";
import { getMealPlansByDateRange } from "@/db/repositories/mealPlansRepository";
import { getIngredientsByRecipeIds } from "@/db/repositories/recipeIngredientsRepository";
import { getFallbackActiveListId, setActiveListId } from "@/db/repositories/activeListRepository";
import { askCulinaryAssistant } from "@/features/ai/aiService";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { useAppTheme } from "@/theme/ThemeProvider";
import { useRecipes } from "@/features/recipes/useRecipes";
import { FONTS } from "@/theme/tokens";

import { useMealPlans } from "./useMealPlans";

// ── Types ────────────────────────────────────────────────────────────────────

type MergedIngredient = {
  name: string;
  quantity: string | null;
  unit: string | null;
};

// ── Helper: merge duplicate ingredients (Feature 6) ─────────────────────────

/**
 * Fusionne les ingrédients identiques (même nom, même unité) en additionnant
 * leurs quantités numériques. Si les quantités ne sont pas numériques ou si
 * les unités diffèrent, les entrées sont conservées séparément.
 */
function mergeIngredients(
  raw: { name: string; quantity: string | null; unit: string | null }[],
): MergedIngredient[] {
  const map = new Map<string, MergedIngredient>();

  for (const item of raw) {
    const unit = item.unit?.trim().toLowerCase() ?? "";
    const key = `${item.name.trim().toLowerCase()}||${unit}`;

    if (map.has(key)) {
      const existing = map.get(key)!;
      const existingNum = parseFloat(existing.quantity ?? "");
      const newNum = parseFloat(item.quantity ?? "");

      if (!isNaN(existingNum) && !isNaN(newNum)) {
        // Both numeric → add them
        const sum = existingNum + newNum;
        existing.quantity = Number.isInteger(sum) ? String(sum) : sum.toFixed(2).replace(/\.?0+$/, "");
      } else if (item.quantity && !existing.quantity) {
        existing.quantity = item.quantity;
      }
      // Otherwise keep existing as-is
    } else {
      map.set(key, {
        name: item.name.trim(),
        quantity: item.quantity,
        unit: item.unit,
      });
    }
  }

  return Array.from(map.values());
}

// ── Component ────────────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const theme = useAppTheme();
  const { colors, radius, shadow } = theme;
  const { showToast } = useFeedback();
  const { recipes } = useRecipes();
  const { key, status } = useGeminiKey();
  const aiEnabled = status === "valid" && Boolean(key.trim());

  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);

  // Plan modal
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showRecipePicker, setShowRecipePicker] = useState(false);
  const [mealType, setMealType] = useState<"midi" | "soir">("midi");
  const [note, setNote] = useState("");
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);

  // Week list modal
  const [showWeekModal, setShowWeekModal] = useState(false);
  const [weekIngredients, setWeekIngredients] = useState<MergedIngredient[]>([]);

  // Note → list modal
  const [showNoteToList, setShowNoteToList] = useState(false);
  const [noteToListText, setNoteToListText] = useState<string>("");
  const [availableLists, setAvailableLists] = useState<{ id: string; name: string; color: string }[]>([]);

  // Culinary assistant modal (Feature 5)
  const [showAssistant, setShowAssistant] = useState(false);
  const [assistantIngredients, setAssistantIngredients] = useState("");
  const [assistantAnswer, setAssistantAnswer] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);

  const { mealPlans, refresh } = useMealPlans(selectedDate.slice(0, 7));

  const markedDates = useMemo(() => {
    const result: Record<string, { marked: boolean; selected?: boolean; selectedColor?: string; dotColor?: string }> = {};
    for (const plan of mealPlans) {
      result[plan.date] = { marked: true, dotColor: colors.primary };
    }
    result[selectedDate] = {
      ...(result[selectedDate] ?? {}),
      marked: true,
      selected: true,
      selectedColor: colors.primary,
    };
    return result;
  }, [mealPlans, selectedDate, colors.primary]);

  const dayPlans = useMemo(
    () => mealPlans.filter((p) => p.date === selectedDate),
    [mealPlans, selectedDate],
  );

  const selectedRecipeName = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId)?.name ?? null,
    [recipes, selectedRecipeId],
  );

  // ── Handlers ───────────────────────────────────────────────────────────────

  async function savePlan() {
    await createMealPlan({
      date: selectedDate,
      mealType,
      recipeId: selectedRecipeId,
      note: note.trim() || null,
    });
    setNote("");
    setSelectedRecipeId(null);
    setShowPlanModal(false);
    await refresh();
    showToast("Repas planifié", "success");
  }

  async function handleDeletePlan(planId: string) {
    await deleteMealPlan(planId);
    await refresh();
    showToast("Repas supprimé", "info");
  }

  async function prepareWeekList() {
    const endDate = new Date(selectedDate);
    endDate.setDate(endDate.getDate() + 6);
    const plans = await getMealPlansByDateRange(selectedDate, endDate.toISOString().slice(0, 10));
    const recipeIds = plans
      .map((p) => p.recipe_id)
      .filter((v): v is string => Boolean(v));
    const rawIngredients = await getIngredientsByRecipeIds(recipeIds);

    // Feature 6: merge duplicates before showing
    const merged = mergeIngredients(rawIngredients);
    setWeekIngredients(merged);
    setShowWeekModal(true);
  }

  async function createWeekList() {
    // Create a dedicated new list for the week
    const weekLabel = `Semaine du ${new Date(selectedDate).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`;
    const newListId = await createList(weekLabel);
    await setActiveListId(newListId);

    for (const ingredient of weekIngredients) {
      await addIngredientToList({
        listId: newListId,
        name: ingredient.name,
        quantity: ingredient.quantity ?? undefined,
        unit: ingredient.unit ?? undefined,
      });
    }
    setShowWeekModal(false);
    showToast(`Liste « ${weekLabel} » créée (${weekIngredients.length} articles)`, "success");
  }

  async function handleNoteToList(note: string) {
    const lists = await getLists();
    setAvailableLists(lists);
    setNoteToListText(note);
    setShowNoteToList(true);
  }

  async function addNoteToList(listId: string) {
    const lines = noteToListText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const line of lines) {
      await addIngredientToList({ listId, name: line });
    }
    const list = availableLists.find((l) => l.id === listId);
    setShowNoteToList(false);
    showToast(`${lines.length} article${lines.length > 1 ? "s" : ""} ajouté${lines.length > 1 ? "s" : ""} à « ${list?.name ?? "la liste"} »`, "success");
  }

  // Feature 5: culinary assistant
  async function askAssistant() {
    if (!aiEnabled) {
      showToast("Configurez une clé Gemini dans les Paramètres", "warning");
      return;
    }
    if (!assistantIngredients.trim()) return;
    setAssistantLoading(true);
    setAssistantAnswer("");
    try {
      const answer = await askCulinaryAssistant(key, assistantIngredients.trim());
      setAssistantAnswer(answer);
    } catch {
      showToast("Impossible de contacter Gemini", "error");
    } finally {
      setAssistantLoading(false);
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  };

  const styles = makeStyles(colors, radius, shadow);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <Calendar
            current={selectedDate}
            markedDates={markedDates}
            onDayPress={(day: { dateString: string }) => setSelectedDate(day.dateString)}
            theme={{
              selectedDayBackgroundColor: colors.primary,
              todayTextColor: colors.primary,
              arrowColor: colors.primary,
              textSectionTitleColor: colors.text2,
              calendarBackground: colors.surface,
              dayTextColor: colors.text,
              monthTextColor: colors.text,
            }}
          />
        </Card>

        <Card>
          <View style={styles.dayHeader}>
            <Text style={styles.dayTitle}>{formatDate(selectedDate)}</Text>
            <Pressable style={styles.planBtn} onPress={() => setShowPlanModal(true)}>
              <Text style={styles.planBtnText}>+ Planifier</Text>
            </Pressable>
          </View>

          {dayPlans.length === 0 ? (
            <View style={styles.slot}>
              <Text style={styles.slotEmpty}>Aucun repas planifié ce jour.</Text>
            </View>
          ) : (
            dayPlans.map((plan) => (
              <View key={plan.id} style={styles.slot}>
                <View style={styles.slotLeft}>
                  <Text style={styles.slotLabel}>
                    {plan.meal_type === "midi" ? "🍱 Midi" : "🌙 Soir"}
                  </Text>
                  <Text style={styles.slotValue}>
                    {plan.recipe_name ?? plan.note ?? "Repas planifié"}
                  </Text>
                  {/* Feature #4: note → list button */}
                  {plan.note && !plan.recipe_id && (
                    <Pressable
                      onPress={() => void handleNoteToList(plan.note!)}
                      accessibilityLabel="Ajouter la note à une liste"
                      accessibilityRole="button"
                      style={styles.noteToListBtn}
                    >
                      <Text style={styles.noteToListText}>📋 → Liste</Text>
                    </Pressable>
                  )}
                </View>
                <Pressable
                  onPress={() => void handleDeletePlan(plan.id)}
                  hitSlop={8}
                  accessibilityLabel={`Supprimer le repas ${plan.recipe_name ?? plan.note ?? ""}`}
                  accessibilityRole="button"
                >
                  <Text style={styles.deleteIcon}>✕</Text>
                </Pressable>
              </View>
            ))
          )}
        </Card>

        <Pressable
          style={styles.generateBtn}
          onPress={() => void prepareWeekList()}
          accessibilityLabel="Générer la liste de la semaine"
          accessibilityRole="button"
        >
          <Text style={styles.generateText}>📋 Générer la liste de la semaine</Text>
        </Pressable>

        {/* Feature 5: Culinary assistant button */}
        <Pressable
          style={[styles.assistantBtn, !aiEnabled && styles.assistantBtnDisabled]}
          onPress={() => {
            if (!aiEnabled) {
              showToast("Configurez une clé Gemini dans les Paramètres", "warning");
              return;
            }
            setAssistantAnswer("");
            setShowAssistant(true);
          }}
        >
          <Text style={styles.assistantBtnText}>
            {aiEnabled ? "🤖 Assistant culinaire IA" : "🤖 Assistant IA (clé requise)"}
          </Text>
        </Pressable>
      </ScrollView>

      {/* ── Modal: Plan Meal ──────────────────────────────────────────────── */}
      <Modal
        visible={showPlanModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPlanModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Planifier un repas</Text>
            <Text style={styles.modalDate}>{formatDate(selectedDate)}</Text>

            <View style={styles.toggleRow}>
              {(["midi", "soir"] as const).map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setMealType(type)}
                  style={[styles.toggleChip, mealType === type && styles.toggleChipActive]}
                >
                  <Text style={[styles.toggleText, mealType === type && styles.toggleTextActive]}>
                    {type === "midi" ? "🍱 Midi" : "🌙 Soir"}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setShowRecipePicker(true)}
              style={styles.recipePickerBtn}
            >
              <Text style={selectedRecipeName ? styles.recipePickerSelected : styles.recipePickerPlaceholder}>
                {selectedRecipeName ?? "Choisir une recette (optionnel)"}
              </Text>
              <Text style={styles.recipePickerArrow}>›</Text>
            </Pressable>

            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Note (optionnel)"
              style={styles.modalInput}
              placeholderTextColor={colors.text3}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowPlanModal(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={savePlan} style={styles.modalPrimary}>
                <Text style={styles.modalPrimaryText}>Enregistrer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Recipe Picker ──────────────────────────────────────────── */}
      <Modal
        visible={showRecipePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRecipePicker(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: "70%" }]}>
            <Text style={styles.modalTitle}>Choisir une recette</Text>
            <ScrollView style={{ maxHeight: 350 }}>
              <Pressable
                onPress={() => { setSelectedRecipeId(null); setShowRecipePicker(false); }}
                style={styles.pickerItem}
              >
                <Text style={[styles.pickerItemText, { color: colors.text2 }]}>— Aucune recette —</Text>
              </Pressable>
              {recipes.map((recipe) => (
                <Pressable
                  key={recipe.id}
                  onPress={() => { setSelectedRecipeId(recipe.id); setShowRecipePicker(false); }}
                  style={[styles.pickerItem, selectedRecipeId === recipe.id && styles.pickerItemActive]}
                >
                  <Text style={[styles.pickerItemText, selectedRecipeId === recipe.id && { color: colors.primary }]}>
                    {recipe.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setShowRecipePicker(false)} style={styles.modalSecondary}>
              <Text style={styles.modalSecondaryText}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Week Ingredients Summary (Feature 6: merged) ───────────── */}
      <Modal
        visible={showWeekModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWeekModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: "75%" }]}>
            <Text style={styles.modalTitle}>Ingrédients de la semaine</Text>
            {weekIngredients.length > 0 && (
              <Text style={styles.mergeNote}>
                {weekIngredients.length} article{weekIngredients.length > 1 ? "s" : ""} (doublons fusionnés)
              </Text>
            )}
            {weekIngredients.length === 0 ? (
              <Text style={{ color: colors.text2, marginBottom: 12 }}>
                Aucun ingrédient trouvé pour cette semaine.
              </Text>
            ) : (
              <ScrollView style={{ maxHeight: 300, marginBottom: 12 }}>
                {weekIngredients.map((ingredient, index) => (
                  <View key={index} style={styles.ingredientRow}>
                    <Text style={styles.ingredientDot}>•</Text>
                    <Text style={styles.ingredientText}>
                      {ingredient.name}
                      {ingredient.quantity
                        ? ` — ${ingredient.quantity}${ingredient.unit ? ` ${ingredient.unit}` : ""}`
                        : ""}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowWeekModal(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Fermer</Text>
              </Pressable>
              <Pressable
                onPress={createWeekList}
                style={[styles.modalPrimary, weekIngredients.length === 0 && { opacity: 0.45 }]}
                disabled={weekIngredients.length === 0}
              >
                <Text style={styles.modalPrimaryText}>Créer la liste</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Culinary Assistant (Feature 5) ────────────────────────── */}
      <Modal
        visible={showAssistant}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAssistant(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: "85%" }]}>
            <Text style={styles.modalTitle}>🤖 Assistant culinaire</Text>
            <Text style={styles.assistantHint}>
              Listez les ingrédients disponibles et Gemini vous propose des recettes.
            </Text>

            <TextInput
              value={assistantIngredients}
              onChangeText={setAssistantIngredients}
              placeholder="Ex : tomates, pâtes, fromage, basilic…"
              placeholderTextColor={colors.text3}
              style={[styles.modalInput, styles.modalTextArea]}
              multiline
              editable={!assistantLoading}
            />

            <Pressable
              onPress={askAssistant}
              style={[styles.modalPrimary, (!assistantIngredients.trim() || assistantLoading) && { opacity: 0.5 }]}
              disabled={!assistantIngredients.trim() || assistantLoading}
            >
              {assistantLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.modalPrimaryText}>✨ Suggérer des recettes</Text>
              )}
            </Pressable>

            {assistantAnswer ? (
              <ScrollView style={styles.assistantAnswer} showsVerticalScrollIndicator={false}>
                <Text style={styles.assistantAnswerText}>{assistantAnswer}</Text>
              </ScrollView>
            ) : null}

            <Pressable onPress={() => { setShowAssistant(false); setAssistantAnswer(""); }} style={styles.modalSecondary}>
              <Text style={styles.modalSecondaryText}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
      {/* ── Modal: Note → Liste (Feature #4) ────────────────────────────── */}
      <Modal
        visible={showNoteToList}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNoteToList(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: "70%" }]}>
            <Text style={styles.modalTitle}>Ajouter à une liste</Text>
            <Text style={{ color: colors.text2, fontFamily: FONTS.body, fontSize: 13 }}>
              Note : <Text style={{ color: colors.text, fontWeight: "700" }}>{noteToListText}</Text>
            </Text>
            {availableLists.length === 0 ? (
              <Text style={{ color: colors.text2, fontFamily: FONTS.body }}>Aucune liste disponible.</Text>
            ) : (
              <ScrollView style={{ maxHeight: 250 }}>
                {availableLists.map((list) => (
                  <Pressable
                    key={list.id}
                    onPress={() => void addNoteToList(list.id)}
                    style={styles.pickerItem}
                    accessibilityLabel={`Ajouter à la liste ${list.name}`}
                    accessibilityRole="button"
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: list.color }} />
                      <Text style={styles.pickerItemText}>{list.name}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <Pressable onPress={() => setShowNoteToList(false)} style={styles.modalSecondary}>
              <Text style={styles.modalSecondaryText}>Annuler</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

function makeStyles(
  colors: ReturnType<typeof useAppTheme>["colors"],
  radius: ReturnType<typeof useAppTheme>["radius"],
  shadow: ReturnType<typeof useAppTheme>["shadow"],
) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.bg },
    content: { padding: 16, gap: 16, paddingBottom: 32 },
    dayHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    dayTitle: { fontSize: 15, fontWeight: "800", color: colors.text, flex: 1, textTransform: "capitalize", fontFamily: FONTS.displaySemi },
    planBtn: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
    },
    planBtnText: { color: "#fff", fontWeight: "800", fontSize: 13, fontFamily: FONTS.displaySemi },
    slot: {
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    slotLeft: { flex: 1 },
    slotEmpty: { color: colors.text2, fontStyle: "italic", fontFamily: FONTS.body },
    slotLabel: { color: colors.primary, fontWeight: "800", fontSize: 13, fontFamily: FONTS.bodySemi },
    slotValue: { color: colors.text, marginTop: 4, fontSize: 14, fontFamily: FONTS.body },
    deleteIcon: { color: colors.text3, fontWeight: "800", paddingHorizontal: 8, fontFamily: FONTS.displayBold },
    noteToListBtn: {
      marginTop: 6,
      alignSelf: "flex-start",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
      backgroundColor: colors.primary + "18",
      borderWidth: 1,
      borderColor: colors.primary + "44",
    },
    noteToListText: { color: colors.primary, fontSize: 12, fontWeight: "700", fontFamily: FONTS.bodySemi },
    generateBtn: {
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      paddingVertical: 15,
      alignItems: "center",
    },
    generateText: { color: "#fff", fontWeight: "800", fontSize: 15, fontFamily: FONTS.displaySemi },
    assistantBtn: {
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary,
      paddingVertical: 15,
      alignItems: "center",
    },
    assistantBtnDisabled: { borderColor: colors.border, opacity: 0.6 },
    assistantBtnText: { color: colors.primary, fontWeight: "800", fontSize: 15, fontFamily: FONTS.displaySemi },
    mergeNote: { color: colors.text3, fontSize: 12, marginBottom: 4, fontFamily: FONTS.body },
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
    modalTitle: { fontSize: 18, fontWeight: "800", color: colors.text, fontFamily: FONTS.displayBold },
    modalDate: { color: colors.text2, marginTop: -6, textTransform: "capitalize", fontFamily: FONTS.body },
    toggleRow: { flexDirection: "row", gap: 8 },
    toggleChip: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      alignItems: "center",
    },
    toggleChipActive: { backgroundColor: colors.primary },
    toggleText: { color: colors.text, fontWeight: "800", fontFamily: FONTS.displaySemi },
    toggleTextActive: { color: "#fff" },
    recipePickerBtn: {
      minHeight: 48,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    recipePickerPlaceholder: { color: colors.text3, fontSize: 15, fontFamily: FONTS.body },
    recipePickerSelected: { color: colors.text, fontWeight: "700", fontSize: 15, flex: 1, fontFamily: FONTS.bodySemi },
    recipePickerArrow: { color: colors.text3, fontSize: 22 },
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
    modalTextArea: { minHeight: 80, textAlignVertical: "top", paddingTop: 12 },
    modalActions: { flexDirection: "row", gap: 10 },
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
    modalPrimaryText: { color: "#fff", fontWeight: "800", fontFamily: FONTS.displaySemi },
    pickerItem: {
      paddingVertical: 14,
      paddingHorizontal: 4,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    pickerItemActive: { backgroundColor: colors.primary + "11" },
    pickerItemText: { color: colors.text, fontWeight: "600", fontSize: 15, fontFamily: FONTS.body },
    ingredientRow: { flexDirection: "row", gap: 8, paddingVertical: 4 },
    ingredientDot: { color: colors.primary, fontWeight: "800", fontFamily: FONTS.displayBold },
    ingredientText: { color: colors.text, flex: 1, fontFamily: FONTS.body },
    assistantHint: { color: colors.text2, fontSize: 13, lineHeight: 18, fontFamily: FONTS.body },
    assistantAnswer: {
      maxHeight: 260,
      backgroundColor: colors.surface2,
      borderRadius: radius.md,
      padding: 12,
    },
    assistantAnswerText: { color: colors.text, lineHeight: 22, fontSize: 14, fontFamily: FONTS.body },
  });
}