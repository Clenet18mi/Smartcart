import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { EmptyState } from "@/components/EmptyState";
import { LoaderModal } from "@/components/LoaderModal";
import { SheetModal } from "@/components/SheetModal";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { addIngredientToList } from "@/db/repositories/itemsCrud";
import { addRecipeIngredient } from "@/db/repositories/recipeIngredientsCrud";
import { getFallbackActiveListId } from "@/db/repositories/activeListRepository";
import { createRecipe, deleteRecipe } from "@/db/repositories/recipesCrud";
import {
  getIngredientsByRecipe,
  type RecipeIngredientRecord,
} from "@/db/repositories/recipeIngredientsRepository";
import { getRecipeById, type RecipeRecord } from "@/db/repositories/recipesRepository";
import { extractRecipeFromUrl } from "@/features/ai/aiService";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { useRecipes } from "./useRecipes";
import { useAppTheme } from "@/theme/ThemeProvider";
import { pickAndSaveImage, type LocalImage } from "@/services/media/MediaService";
import * as FileSystem from 'expo-file-system';

type AddMode = "manual" | "url";

// ... [existing imports]

export default function RecipesScreen() {
  const theme = useAppTheme();
  const { colors, radius, shadow } = theme;
  const { showToast } = useFeedback();
  const { key, status } = useGeminiKey();
  const { recipes, refresh } = useRecipes();
  const { width } = useWindowDimensions();

  const [query, setQuery] = useState("");
  const [addMode, setAddMode] = useState<AddMode>("manual");
  const [showAdd, setShowAdd] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [loader, setLoader] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeRecord | null>(null);
  const [ingredients, setIngredients] = useState<RecipeIngredientRecord[]>([]);

  // Manual form
  const [recipeName, setRecipeName] = useState("");
  const [recipeCategory, setRecipeCategory] = useState("Plat");
  const [recipeInstructions, setRecipeInstructions] = useState("");
  const [ingredientName, setIngredientName] = useState("");
  const [ingredientQty, setIngredientQty] = useState("");
  const [ingredientUnit, setIngredientUnit] = useState("");
  const [recipeImage, setRecipeImage] = useState<LocalImage | null>(null);

  // URL form
  const [recipeUrl, setRecipeUrl] = useState("");
  
  const aiEnabled = status === "valid" && Boolean(key.trim());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || (r.category ?? "").toLowerCase().includes(q),
    );
  }, [query, recipes]);

  const cardWidth = (width - 48) / 2;

  function openAdd(mode: AddMode) {
    setAddMode(mode);
    setShowAdd(true);
  }

  async function handlePickImage() {
    const img = await pickAndSaveImage();
    if (img) setRecipeImage(img);
  }

  function resetManualForm() {
    setRecipeName("");
    setRecipeCategory("Plat");
    setRecipeInstructions("");
    setIngredientName("");
    setIngredientQty("");
    setIngredientUnit("");
    setRecipeImage(null);
  }

  async function createNewRecipe() {
    if (!recipeName.trim()) return;
    const id = await createRecipe({
      name: recipeName,
      category: recipeCategory,
      instructions: recipeInstructions,
      imageUri: recipeImage?.name,
    });

    if (ingredientName.trim()) {
      await addRecipeIngredient({
        recipeId: id,
        name: ingredientName,
        quantity: ingredientQty || undefined,
        unit: ingredientUnit || undefined,
        sortOrder: 0,
      });
    }
    resetManualForm();
    setShowAdd(false);
    await refresh();
    showToast("Recette ajoutée", "success");
  }

  async function openDetail(recipeId: string) {
    const recipe = await getRecipeById(recipeId);
    if (!recipe) return;
    setSelectedRecipe(recipe);
    setIngredients(await getIngredientsByRecipe(recipeId));
    setShowDetail(true);
  }

  async function addIngredientsToList() {
    const activeListId = await getFallbackActiveListId();
    if (!activeListId) {
      showToast("Aucune liste active trouvée", "warning");
      return;
    }
    for (const ingredient of ingredients) {
      await addIngredientToList({
        listId: activeListId,
        name: ingredient.name,
        quantity: ingredient.quantity ?? undefined,
        unit: ingredient.unit ?? undefined,
      });
    }
    showToast(`${ingredients.length} ingrédient(s) ajouté(s) à la liste`, "success");
    setShowDetail(false);
  }

  async function quickAddToList(recipeId: string) {
    const activeListId = await getFallbackActiveListId();
    if (!activeListId) {
      showToast("Aucune liste active trouvée", "warning");
      return;
    }
    const ingr = await getIngredientsByRecipe(recipeId);
    for (const ingredient of ingr) {
      await addIngredientToList({
        listId: activeListId,
        name: ingredient.name,
        quantity: ingredient.quantity ?? undefined,
        unit: ingredient.unit ?? undefined,
      });
    }
    showToast("Ingrédients ajoutés à la liste", "success");
  }

  async function importFromUrl() {
    if (!aiEnabled) {
      showToast("Configurez une clé Gemini dans les Paramètres.", "warning");
      return;
    }
    if (!recipeUrl.trim()) return;
    setLoader(true);
    try {
      const extracted = await extractRecipeFromUrl(key, recipeUrl.trim());
      const id = await createRecipe({
        name: extracted.name || "Recette importée",
        category: extracted.category ?? undefined,
        instructions: extracted.instructions ?? undefined,
        sourceUrl: recipeUrl.trim(),
      });
      for (let i = 0; i < extracted.ingredients.length; i++) {
        const ingredient = extracted.ingredients[i];
        await addRecipeIngredient({
          recipeId: id,
          name: ingredient.name,
          quantity: ingredient.quantity,
          unit: ingredient.unit,
          sortOrder: i,
        });
      }
      await refresh();
      showToast("Recette importée depuis l'URL", "success");
      setShowAdd(false);
      setRecipeUrl("");
    } catch {
      showToast("Impossible d'extraire la recette", "error");
    } finally {
      setLoader(false);
    }
  }

  async function doDeleteRecipe() {
    if (!selectedRecipe) return;
    await deleteRecipe(selectedRecipe.id);
    setShowDeleteConfirm(false);
    setShowDetail(false);
    setSelectedRecipe(null);
    await refresh();
    showToast("Recette supprimée", "info");
  }

  const CATEGORY_COLORS: Record<string, string> = {
    Plat: colors.primary,
    Entrée: "#FF9500",
    Dessert: "#FF6B35",
    Soupe: "#5AC8FA",
    Salade: "#34C759",
  };

  function categoryColor(cat?: string | null) {
    return CATEGORY_COLORS[cat ?? ""] ?? colors.text3;
  }

  const styles = makeStyles(colors, radius, shadow);

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.searchWrap}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Chercher une recette…"
            placeholderTextColor={colors.text3}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mes recettes ({filtered.length})</Text>
          <View style={styles.addButtons}>
            <Pressable style={styles.addBtn} onPress={() => openAdd("url")} accessibilityRole="button" accessibilityLabel="Ajouter une recette par URL">
              <Text style={styles.addBtnText}>🔗 URL</Text>
            </Pressable>
            <Pressable style={styles.addBtnPrimary} onPress={() => openAdd("manual")} accessibilityRole="button" accessibilityLabel="Ajouter une recette manuellement">
              <Text style={styles.addBtnPrimaryText}>+ Ajouter</Text>
            </Pressable>
          </View>
        </View>

        {filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState>Aucune recette enregistrée pour l'instant.</EmptyState>
          </View>
        ) : (
          <View style={styles.grid}>
            {filtered.map((recipe) => (
              <Pressable
                key={recipe.id}
                onPress={() => void openDetail(recipe.id)}
                style={[styles.gridCard, { width: cardWidth }]}
                accessibilityRole="button"
                accessibilityLabel={`Voir la recette ${recipe.name}`}
              >
                <View style={styles.recipePlaceholderImage}>
                  <Text style={styles.recipePlaceholderEmoji}>🍽️</Text>
                </View>
                <View style={styles.recipeCardBody}>
                  <Text style={styles.recipeName} numberOfLines={2}>
                    {recipe.name}
                  </Text>
                  <View style={styles.recipeFooter}>
                    <View style={[styles.categoryBadge, { backgroundColor: categoryColor(recipe.category) + "22" }]}>
                      <Text style={[styles.categoryBadgeText, { color: categoryColor(recipe.category) }]}>
                        {recipe.category ?? "Autre"}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => void quickAddToList(recipe.id)}
                      style={styles.quickAddBtn}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Ajouter les ingrédients de ${recipe.name} à la liste`}
                    >
                      <Text style={styles.quickAddBtnText}>+</Text>
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal: Add Recipe */}
      <SheetModal
        visible={showAdd}
        title={addMode === "manual" ? "Nouvelle recette" : "Ajouter par URL"}
        onClose={() => setShowAdd(false)}
      >
        <View style={{ gap: 12 }}>
          <View style={styles.segmentRow}>
            <Pressable
              style={[styles.segmentBtn, addMode === "manual" && styles.segmentBtnActive]}
              onPress={() => setAddMode("manual")}
              accessibilityRole="tab"
              accessibilityLabel="Saisie manuelle"
              accessibilityState={{ selected: addMode === "manual" }}
            >
              <Text style={[styles.segmentText, addMode === "manual" && styles.segmentTextActive]}>
                Manuel
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segmentBtn, addMode === "url" && styles.segmentBtnActive]}
              onPress={() => setAddMode("url")}
              accessibilityRole="tab"
              accessibilityLabel="Ajouter par URL"
              accessibilityState={{ selected: addMode === "url" }}
            >
              <Text style={[styles.segmentText, addMode === "url" && styles.segmentTextActive]}>
                Par URL
              </Text>
            </Pressable>
          </View>

          {addMode === "manual" ? (
            <>
              <TextInput
                value={recipeName}
                onChangeText={setRecipeName}
                placeholder="Nom de la recette"
                style={styles.modalInput}
                placeholderTextColor={colors.text3}
              />
              <TextInput
                value={recipeCategory}
                onChangeText={setRecipeCategory}
                placeholder="Catégorie (Plat, Dessert…)"
                style={styles.modalInput}
                placeholderTextColor={colors.text3}
              />
              <TextInput
                value={recipeInstructions}
                onChangeText={setRecipeInstructions}
                placeholder="Instructions (étapes…)"
                multiline
                style={[styles.modalInput, styles.modalTextArea]}
                placeholderTextColor={colors.text3}
              />
              <Text style={styles.modalSubTitle}>Premier ingrédient</Text>
              <Pressable style={styles.imagePicker} onPress={handlePickImage}>
                <Text style={styles.imagePickerText}>
                  {recipeImage ? "📸 Photo sélectionnée" : "🖼️ Ajouter une photo"}
                </Text>
              </Pressable>
              <TextInput
                value={ingredientName}
                onChangeText={setIngredientName}
                placeholder="Nom de l'ingrédient"
                style={styles.modalInput}
                placeholderTextColor={colors.text3}
              />
              <View style={styles.modalRow}>
                <TextInput
                  value={ingredientQty}
                  onChangeText={setIngredientQty}
                  placeholder="Qté"
                  style={[styles.modalInput, styles.modalHalf]}
                  placeholderTextColor={colors.text3}
                />
                <TextInput
                  value={ingredientUnit}
                  onChangeText={setIngredientUnit}
                  placeholder="Unité"
                  style={[styles.modalInput, styles.modalHalf]}
                  placeholderTextColor={colors.text3}
                />
              </View>
              <View style={styles.modalActions}>
                <Pressable onPress={() => setShowAdd(false)} style={styles.modalSecondary} accessibilityRole="button" accessibilityLabel="Annuler">
                  <Text style={styles.modalSecondaryText}>Annuler</Text>
                </Pressable>
                <Pressable onPress={createNewRecipe} style={styles.modalPrimary} accessibilityRole="button" accessibilityLabel="Créer la recette">
                  <Text style={styles.modalPrimaryText}>Créer</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.helper}>
                {aiEnabled
                  ? "✅ Clé Gemini active. Extraction automatique possible."
                  : "⚠️ Fonctions IA désactivées. Configurez une clé dans les Paramètres."}
              </Text>
              <TextInput
                value={recipeUrl}
                onChangeText={setRecipeUrl}
                placeholder="https://…"
                style={styles.modalInput}
                placeholderTextColor={colors.text3}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
              />
              <View style={styles.modalActions}>
                <Pressable onPress={() => setShowAdd(false)} style={styles.modalSecondary} accessibilityRole="button" accessibilityLabel="Annuler">
                  <Text style={styles.modalSecondaryText}>Annuler</Text>
                </Pressable>
                <Pressable
                  onPress={importFromUrl}
                  style={[styles.modalPrimary, !aiEnabled && styles.disabledBtn]}
                  disabled={!aiEnabled}
                  accessibilityRole="button"
                  accessibilityLabel="Importer la recette depuis l'URL"
                  accessibilityState={{ disabled: !aiEnabled }}
                >
                  <Text style={styles.modalPrimaryText}>Importer</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </SheetModal>

      {/* Modal: Recipe Detail */}
      <SheetModal
        visible={showDetail}
        title={selectedRecipe?.name ?? "Recette"}
        onClose={() => setShowDetail(false)}
      >
        <View style={{ gap: 14 }}>
          {selectedRecipe?.category ? (
            <View style={[styles.categoryBadge, { alignSelf: "flex-start", backgroundColor: categoryColor(selectedRecipe.category) + "22" }]}>
              <Text style={[styles.categoryBadgeText, { color: categoryColor(selectedRecipe.category) }]}>
                {selectedRecipe.category}
              </Text>
            </View>
          ) : null}

          {ingredients.length > 0 ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Ingrédients</Text>
              {ingredients.map((ingredient) => (
                <View key={ingredient.id} style={styles.ingredientRow}>
                  <Text style={styles.ingredientDot}>•</Text>
                  <Text style={styles.detailIngredient}>
                    {ingredient.name}
                    {ingredient.quantity ? ` — ${ingredient.quantity}${ingredient.unit ? ` ${ingredient.unit}` : ""}` : ""}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {selectedRecipe?.instructions ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Instructions</Text>
              <Text style={styles.detailInstructions}>{selectedRecipe.instructions}</Text>
            </View>
          ) : null}

          <View style={styles.modalActions}>
            <Pressable onPress={() => setShowDeleteConfirm(true)} style={styles.modalDanger} accessibilityRole="button" accessibilityLabel="Supprimer la recette">
              <Text style={styles.modalDangerText}>🗑️</Text>
            </Pressable>
            <Pressable onPress={addIngredientsToList} style={[styles.modalPrimary, { flex: 3 }]} accessibilityRole="button" accessibilityLabel="Ajouter les ingrédients à la liste active">
              <Text style={styles.modalPrimaryText}>+ Ajouter à la liste</Text>
            </Pressable>
          </View>
        </View>
      </SheetModal>

      {/* Modal: Delete Recipe Confirmation */}
      <SheetModal
        visible={showDeleteConfirm}
        title="Supprimer la recette ?"
        onClose={() => setShowDeleteConfirm(false)}
      >
        <View style={{ gap: 12 }}>
          <Text style={{ color: colors.text2 }}>
            « {selectedRecipe?.name} » sera définitivement supprimée.
          </Text>
          <View style={styles.modalActions}>
            <Pressable onPress={() => setShowDeleteConfirm(false)} style={styles.modalSecondary} accessibilityRole="button" accessibilityLabel="Annuler la suppression">
              <Text style={styles.modalSecondaryText}>Annuler</Text>
            </Pressable>
            <Pressable onPress={doDeleteRecipe} style={[styles.modalPrimary, { backgroundColor: colors.error }]} accessibilityRole="button" accessibilityLabel="Confirmer la suppression de la recette">
              <Text style={styles.modalPrimaryText}>Supprimer</Text>
            </Pressable>
          </View>
        </View>
      </SheetModal>

      <LoaderModal visible={loader} title="Extraction en cours…" subtitle="Analyse de la page avec Gemini" />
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
    content: { padding: 16, gap: 16, paddingBottom: 32 },
    searchWrap: { flexDirection: "row", gap: 8 },
    searchInput: {
      flex: 1,
      minHeight: 46,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.full,
      paddingHorizontal: 16,
      color: colors.text,
    },
    sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    sectionTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
    addButtons: { flexDirection: "row", gap: 8 },
    addBtn: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
    },
    addBtnText: { color: colors.text, fontWeight: "700", fontSize: 13 },
    addBtnPrimary: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
    },
    addBtnPrimaryText: { color: "#fff", fontWeight: "800", fontSize: 13 },
    emptyWrap: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: 16,
    },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
    gridCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      overflow: "hidden",
      ...shadow.sm,
    },
    recipePlaceholderImage: {
      height: 100,
      backgroundColor: colors.surface3,
      alignItems: "center",
      justifyContent: "center",
    },
    recipePlaceholderEmoji: { fontSize: 36 },
    recipeCardBody: { padding: 10, gap: 8 },
    recipeName: { fontWeight: "800", color: colors.text, fontSize: 14, lineHeight: 18 },
    recipeFooter: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    categoryBadge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    categoryBadgeText: { fontSize: 11, fontWeight: "700" },
    quickAddBtn: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    quickAddBtnText: { color: "#fff", fontWeight: "800", fontSize: 14, lineHeight: 14 },
    imagePicker: {
      paddingVertical: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
      alignItems: "center",
      marginBottom: 8,
    },
    imagePickerText: { color: colors.text, fontWeight: "600" },
    modalInput: {
      minHeight: 48,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
      paddingHorizontal: 14,
      color: colors.text,
      fontSize: 15,
    },
    modalTextArea: { minHeight: 80, textAlignVertical: "top", paddingTop: 12 },
    modalSubTitle: { fontWeight: "800", color: colors.text2, marginTop: 4 },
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
    modalSecondaryText: { color: colors.text, fontWeight: "800" },
    modalPrimary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    modalDanger: {
      width: 48,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.error + "22",
      alignItems: "center",
    },
    modalDangerText: { color: colors.error, fontWeight: "800" },
    modalPrimaryText: { color: "#fff", fontWeight: "800" },
    helper: { color: colors.text2, lineHeight: 20 },
    segmentRow: {
      flexDirection: "row",
      gap: 8,
      backgroundColor: colors.surface3,
      padding: 4,
      borderRadius: radius.full,
    },
    segmentBtn: {
      flex: 1,
      borderRadius: radius.full,
      alignItems: "center",
      paddingVertical: 10,
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      ...shadow.sm,
    },
    segmentText: { color: colors.text2, fontWeight: "800" },
    segmentTextActive: { color: colors.primary, fontWeight: "800" },
    disabledBtn: { opacity: 0.45 },
    detailSection: { gap: 6 },
    detailSectionTitle: { fontWeight: "800", color: colors.text, fontSize: 15 },
    ingredientRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    ingredientDot: { color: colors.primary, fontWeight: "800", marginTop: 1 },
    detailIngredient: { color: colors.text, flex: 1 },
    detailInstructions: { color: colors.text2, lineHeight: 22 },
  });
}