import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Calendar } from "react-native-calendars";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { addIngredientToList } from "@/db/repositories/itemsCrud";
import { createMealPlan } from "@/db/repositories/mealPlansCrud";
import { getMealPlansByDateRange } from "@/db/repositories/mealPlansRepository";
import { getIngredientsByRecipeIds } from "@/db/repositories/recipeIngredientsRepository";
import { getFallbackActiveListId } from "@/db/repositories/activeListRepository";
import { tokens } from "@/theme/tokens";

import { useMealPlans } from "./useMealPlans";

export default function CalendarScreen() {
  const { showToast } = useFeedback();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [mealType, setMealType] = useState<"midi" | "soir">("midi");
  const [note, setNote] = useState("");
  const { mealPlans } = useMealPlans(selectedDate.slice(0, 7));

  const markedDates = useMemo(() => {
    const result: Record<string, { marked: boolean; selected?: boolean; selectedColor?: string }> = {};
    for (const plan of mealPlans) {
      result[plan.date] = { marked: true };
    }
    result[selectedDate] = { marked: true, selected: true, selectedColor: tokens.colors.primary };
    return result;
  }, [mealPlans, selectedDate]);

  async function savePlan() {
    await createMealPlan({ date: selectedDate, mealType, note: note.trim() || null });
    setNote("");
    setShowPlanModal(false);
    showToast("Repas planifié", "success");
  }

  async function generateWeeklyList() {
    const activeListId = await getFallbackActiveListId();
    if (!activeListId) {
      showToast("Aucune liste active trouvée", "warning");
      return;
    }
    const endDate = new Date(selectedDate);
    endDate.setDate(endDate.getDate() + 6);
    const plans = await getMealPlansByDateRange(selectedDate, endDate.toISOString().slice(0, 10));
    const recipeIds = plans.map((plan) => plan.recipe_id).filter((value): value is string => Boolean(value));
    const ingredients = await getIngredientsByRecipeIds(recipeIds);
    for (const ingredient of ingredients) {
      await addIngredientToList({ listId: activeListId, name: ingredient.name, quantity: ingredient.quantity ?? undefined, unit: ingredient.unit ?? undefined });
    }
    showToast("Liste de la semaine générée", "success");
  }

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
              selectedDayBackgroundColor: tokens.colors.primary,
              todayTextColor: tokens.colors.primary,
              arrowColor: tokens.colors.primary,
              textSectionTitleColor: tokens.colors.text2,
            }}
          />
        </Card>

        <Card>
          <Text style={styles.dayTitle}>{selectedDate}</Text>
          <View style={styles.slot}>
            <Text style={styles.slotLabel}>Midi</Text>
            <Text style={styles.slotValue}>Aucun repas planifié</Text>
          </View>
          <View style={styles.slot}>
            <Text style={styles.slotLabel}>Soir</Text>
            <Text style={styles.slotValue}>Aucun repas planifié</Text>
          </View>
          <Pressable style={styles.planBtn} onPress={() => setShowPlanModal(true)}>
            <Text style={styles.planBtnText}>Planifier un repas</Text>
          </Pressable>
        </Card>

        <Pressable style={styles.generateBtn} onPress={generateWeeklyList}>
          <Text style={styles.generateText}>Générer la liste de la semaine</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={showPlanModal} transparent animationType="fade" onRequestClose={() => setShowPlanModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Planifier un repas</Text>
            <View style={styles.toggleRow}>
              <Pressable onPress={() => setMealType("midi")} style={[styles.toggleChip, mealType === "midi" && styles.toggleChipActive]}><Text style={[styles.toggleText, mealType === "midi" && styles.toggleTextActive]}>Midi</Text></Pressable>
              <Pressable onPress={() => setMealType("soir")} style={[styles.toggleChip, mealType === "soir" && styles.toggleChipActive]}><Text style={[styles.toggleText, mealType === "soir" && styles.toggleTextActive]}>Soir</Text></Pressable>
            </View>
            <TextInput value={note} onChangeText={setNote} placeholder="Note" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowPlanModal(false)} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Annuler</Text></Pressable>
              <Pressable onPress={savePlan} style={styles.modalPrimary}><Text style={styles.modalPrimaryText}>Enregistrer</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  dayTitle: { fontSize: 18, fontWeight: "800", color: tokens.colors.text, marginBottom: 12 },
  slot: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: tokens.colors.border },
  slotLabel: { color: tokens.colors.primary, fontWeight: "800" },
  slotValue: { color: tokens.colors.text2, marginTop: 4 },
  planBtn: { marginTop: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, paddingVertical: 12, alignItems: "center" },
  planBtnText: { color: tokens.colors.text, fontWeight: "800" },
  generateBtn: { borderRadius: tokens.radius.full, backgroundColor: tokens.colors.primary, paddingVertical: 14, alignItems: "center" },
  generateText: { color: tokens.colors.textInv, fontWeight: "800" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(10,37,64,0.35)", alignItems: "center", justifyContent: "center", padding: 20 },
  modalCard: { width: "100%", backgroundColor: tokens.colors.surface, borderRadius: tokens.radius.lg, padding: 16, gap: 12 },
  modalTitle: { fontSize: 18, fontWeight: "800", color: tokens.colors.text },
  toggleRow: { flexDirection: "row", gap: 8 },
  toggleChip: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, alignItems: "center" },
  toggleChipActive: { backgroundColor: tokens.colors.primary },
  toggleText: { color: tokens.colors.text, fontWeight: "800" },
  toggleTextActive: { color: tokens.colors.textInv },
  modalInput: { minHeight: 48, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface2, paddingHorizontal: 14, color: tokens.colors.text },
  modalActions: { flexDirection: "row", gap: 10 },
  modalSecondary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, alignItems: "center" },
  modalSecondaryText: { color: tokens.colors.text, fontWeight: "800" },
  modalPrimary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.primary, alignItems: "center" },
  modalPrimaryText: { color: tokens.colors.textInv, fontWeight: "800" },
});
