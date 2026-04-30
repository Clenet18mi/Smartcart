import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { LoaderModal } from "@/components/LoaderModal";
import { SheetModal } from "@/components/SheetModal";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { addIngredientToList } from "@/db/repositories/itemsCrud";
import { addRecipeIngredient } from "@/db/repositories/recipeIngredientsCrud";
import { getFallbackActiveListId } from "@/db/repositories/activeListRepository";
import { createRecipe } from "@/db/repositories/recipesCrud";
import { getIngredientsByRecipe, type RecipeIngredientRecord } from "@/db/repositories/recipeIngredientsRepository";
import { getRecipeById, type RecipeRecord } from "@/db/repositories/recipesRepository";
import { extractRecipeFromUrl } from "@/features/ai/aiService";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { tokens } from "@/theme/tokens";

import { useRecipes } from "./useRecipes";

export default function RecipesScreen() {
  const { showToast } = useFeedback();
  const { key, status } = useGeminiKey();
  const { recipes, refresh } = useRecipes();
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [loader, setLoader] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeRecord | null>(null);
  const [ingredients, setIngredients] = useState<RecipeIngredientRecord[]>([]);
  const [recipeName, setRecipeName] = useState("");
  const [recipeCategory, setRecipeCategory] = useState("Plat");
  const [recipeInstructions, setRecipeInstructions] = useState("");
  const [ingredientName, setIngredientName] = useState("");
  const [ingredientQty, setIngredientQty] = useState("");
  const [ingredientUnit, setIngredientUnit] = useState("");
  const [recipeUrl, setRecipeUrl] = useState("");

  const aiEnabled = status === "valid" && Boolean(key.trim());

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return recipes;
    return recipes.filter((recipe) => recipe.name.toLowerCase().includes(normalized) || (recipe.category ?? "").toLowerCase().includes(normalized));
  }, [query, recipes]);

  async function createNewRecipe() {
    if (!recipeName.trim()) return;
    const id = await createRecipe({ name: recipeName, category: recipeCategory, instructions: recipeInstructions });
    if (ingredientName.trim()) {
      await addRecipeIngredient({ recipeId: id, name: ingredientName, quantity: ingredientQty || undefined, unit: ingredientUnit || undefined, sortOrder: 0 });
    }
    setRecipeName("");
    setRecipeCategory("");
    setRecipeInstructions("");
    setIngredientName("");
    setIngredientQty("");
    setIngredientUnit("");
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
      await addIngredientToList({ listId: activeListId, name: ingredient.name, quantity: ingredient.quantity ?? undefined, unit: ingredient.unit ?? undefined });
    }
    showToast("Ingrédients ajoutés à la liste active", "success");
    setShowDetail(false);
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
      const id = await createRecipe({ name: extracted.name || "Recette importée", category: extracted.category ?? undefined, instructions: extracted.instructions ?? undefined, sourceUrl: recipeUrl.trim() });
      for (let index = 0; index < extracted.ingredients.length; index += 1) {
        const ingredient = extracted.ingredients[index];
        await addRecipeIngredient({ recipeId: id, name: ingredient.name, quantity: ingredient.quantity, unit: ingredient.unit, sortOrder: index });
      }
      await refresh();
      showToast("Recette importée depuis l'URL", "success");
      setShowUrl(false);
      setRecipeUrl("");
    } catch {
      showToast("Impossible d'extraire la recette", "error");
    } finally {
      setLoader(false);
    }
  }

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.searchWrap}>
          <TextInput value={query} onChangeText={setQuery} placeholder="Chercher une recette…" placeholderTextColor={tokens.colors.text3} style={styles.searchInput} />
          <Pressable style={styles.filterBtn} onPress={() => showToast("Filtres à venir", "info")}><Text style={styles.filterText}>Filtres</Text></Pressable>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mes recettes</Text>
          <Pressable style={styles.addBtn} onPress={() => setShowAdd(true)}><Text style={styles.addBtnText}>+ Ajouter</Text></Pressable>
        </View>

        <Card>
          {filtered.length === 0 ? (
            <EmptyState>Aucune recette enregistrée pour l’instant.</EmptyState>
          ) : (
            <View style={{ gap: 12 }}>
              {filtered.map((recipe) => (
                <Pressable key={recipe.id} onPress={() => openDetail(recipe.id)} style={styles.recipeRow}>
                  <View>
                    <Text style={styles.recipeName}>{recipe.name}</Text>
                    <Text style={styles.recipeMeta}>{recipe.category ?? "Sans catégorie"}</Text>
                  </View>
                  <Text style={styles.recipeChevron}>›</Text>
                </Pressable>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      <SheetModal visible={showAdd} title="Nouvelle recette" onClose={() => setShowAdd(false)}>
        <View style={{ gap: 12 }}>
          <View style={styles.segmentRow}>
            <Pressable style={styles.segmentBtnActive}><Text style={styles.segmentTextActive}>Manuel</Text></Pressable>
            <Pressable style={styles.segmentBtn} onPress={() => setShowUrl(true)}><Text style={styles.segmentText}>Par URL</Text></Pressable>
          </View>
          <TextInput value={recipeName} onChangeText={setRecipeName} placeholder="Nom de la recette" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
          <TextInput value={recipeCategory} onChangeText={setRecipeCategory} placeholder="Catégorie" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
          <TextInput value={recipeInstructions} onChangeText={setRecipeInstructions} placeholder="Instructions" multiline style={[styles.modalInput, styles.modalTextArea]} placeholderTextColor={tokens.colors.text3} />
          <Text style={styles.modalSubTitle}>Premier ingrédient</Text>
          <TextInput value={ingredientName} onChangeText={setIngredientName} placeholder="Nom" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} />
          <View style={styles.modalRow}>
            <TextInput value={ingredientQty} onChangeText={setIngredientQty} placeholder="Qté" style={[styles.modalInput, styles.modalHalf]} placeholderTextColor={tokens.colors.text3} />
            <TextInput value={ingredientUnit} onChangeText={setIngredientUnit} placeholder="Unité" style={[styles.modalInput, styles.modalHalf]} placeholderTextColor={tokens.colors.text3} />
          </View>
          <View style={styles.modalActions}>
            <Pressable onPress={() => setShowAdd(false)} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Annuler</Text></Pressable>
            <Pressable onPress={createNewRecipe} style={styles.modalPrimary}><Text style={styles.modalPrimaryText}>Créer</Text></Pressable>
          </View>
        </View>
      </SheetModal>

      <SheetModal visible={showUrl} title="Ajouter par URL" onClose={() => setShowUrl(false)}>
        <View style={{ gap: 12 }}>
          <Text style={styles.helper}>{aiEnabled ? "La clé Gemini est active." : "Les fonctions IA sont désactivées sans clé Gemini."}</Text>
          <TextInput value={recipeUrl} onChangeText={setRecipeUrl} placeholder="https://..." style={styles.modalInput} placeholderTextColor={tokens.colors.text3} autoCapitalize="none" autoCorrect={false} />
          <View style={styles.modalActions}>
            <Pressable onPress={() => setShowUrl(false)} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Annuler</Text></Pressable>
            <Pressable onPress={importFromUrl} style={[styles.modalPrimary, !aiEnabled && styles.disabledBtn]} disabled={!aiEnabled}><Text style={styles.modalPrimaryText}>Importer</Text></Pressable>
          </View>
        </View>
      </SheetModal>

      <SheetModal visible={showDetail} title={selectedRecipe?.name ?? "Recette"} onClose={() => setShowDetail(false)}>
        <View style={{ gap: 12 }}>
          <Text style={styles.recipeMeta}>{selectedRecipe?.category ?? "Sans catégorie"}</Text>
          <View style={{ gap: 8 }}>
            {ingredients.map((ingredient) => (
              <Text key={ingredient.id} style={styles.detailIngredient}>{ingredient.name}</Text>
            ))}
          </View>
          <View style={styles.modalActions}>
            <Pressable onPress={() => setShowDetail(false)} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Fermer</Text></Pressable>
            <Pressable onPress={addIngredientsToList} style={styles.modalPrimary}><Text style={styles.modalPrimaryText}>Ajouter à la liste</Text></Pressable>
          </View>
        </View>
      </SheetModal>

      <LoaderModal visible={loader} title="Connexion à Gemini…" subtitle="Vérification de la clé API" />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 16, gap: 16 },
  searchWrap: { flexDirection: "row", gap: 8 },
  searchInput: { flex: 1, minHeight: 46, backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.border, borderRadius: tokens.radius.full, paddingHorizontal: 16, color: tokens.colors.text },
  filterBtn: { paddingHorizontal: 16, justifyContent: "center", borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3 },
  filterText: { color: tokens.colors.text, fontWeight: "700" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: tokens.colors.text },
  addBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.primary },
  addBtnText: { color: tokens.colors.textInv, fontWeight: "800" },
  recipeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  recipeName: { fontWeight: "800", color: tokens.colors.text },
  recipeMeta: { color: tokens.colors.text2, marginTop: 4, fontSize: 12 },
  recipeChevron: { fontSize: 28, color: tokens.colors.text3 },
  modalInput: { minHeight: 48, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface2, paddingHorizontal: 14, color: tokens.colors.text },
  modalTextArea: { minHeight: 84, textAlignVertical: "top", paddingTop: 12 },
  modalSubTitle: { fontWeight: "800", color: tokens.colors.text2, marginTop: 4 },
  modalRow: { flexDirection: "row", gap: 10 },
  modalHalf: { flex: 1 },
  modalActions: { flexDirection: "row", gap: 10 },
  modalSecondary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, alignItems: "center" },
  modalSecondaryText: { color: tokens.colors.text, fontWeight: "800" },
  modalPrimary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.primary, alignItems: "center" },
  modalPrimaryText: { color: tokens.colors.textInv, fontWeight: "800" },
  detailIngredient: { color: tokens.colors.text, fontWeight: "700" },
  helper: { color: tokens.colors.text2 },
  segmentRow: { flexDirection: "row", gap: 8, backgroundColor: tokens.colors.surface3, padding: 4, borderRadius: tokens.radius.full },
  segmentBtn: { flex: 1, borderRadius: tokens.radius.full, alignItems: "center", paddingVertical: 10 },
  segmentBtnActive: { flex: 1, borderRadius: tokens.radius.full, alignItems: "center", paddingVertical: 10, backgroundColor: tokens.colors.surface, ...tokens.shadow.sm },
  segmentText: { color: tokens.colors.text2, fontWeight: "800" },
  segmentTextActive: { color: tokens.colors.primary, fontWeight: "800" },
  disabledBtn: { opacity: 0.45 },
});
