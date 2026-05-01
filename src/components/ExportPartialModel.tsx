/**
 * ExportPartialModal.tsx
 *
 * Modal d'export partiel : permet d'exporter une seule liste
 * (avec ses articles) ou une seule recette (avec ses ingrédients)
 * sous forme de fichier JSON chiffré AES partageable.
 *
 * Feature #7 — export partiel du cahier des charges.
 */

import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { exportList, exportRecipe } from "@/db/repositories/dataRepository";
import { getLists } from "@/db/repositories/listsRepository";
import { getRecipes } from "@/db/repositories/recipesRepository";
import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";

// Chiffrement AES via crypto-js (déjà présent dans le projet)
async function encryptJson(data: unknown, passphrase: string): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const CryptoJS = require("crypto-js") as typeof import("crypto-js");
  const json = JSON.stringify(data);
  return CryptoJS.AES.encrypt(json, passphrase).toString();
}

type Tab = "list" | "recipe";

interface Props {
  visible: boolean;
  passphrase: string;
  onClose: () => void;
}

export function ExportPartialModal({ visible, passphrase, onClose }: Props) {
  const { colors, radius, shadow } = useAppTheme();
  const [tab, setTab] = useState<Tab>("list");
  const [lists, setLists] = useState<{ id: string; name: string; color: string }[]>([]);
  const [recipes, setRecipes] = useState<{ id: string; name: string; category: string | null }[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setSelectedId(null);
    setFetchingData(true);
    void Promise.all([getLists(), getRecipes()]).then(([l, r]) => {
      setLists(l);
      setRecipes(r);
      setFetchingData(false);
    });
  }, [visible]);

  const items = useMemo(
    () =>
      tab === "list"
        ? lists.map((l) => ({ id: l.id, label: l.name, color: l.color }))
        : recipes.map((r) => ({ id: r.id, label: r.name, color: colors.primary })),
    [tab, lists, recipes, colors.primary],
  );

  async function handleExport() {
    if (!selectedId) return;
    setLoading(true);
    try {
      const raw =
        tab === "list"
          ? await exportList(selectedId)
          : await exportRecipe(selectedId);

      const encrypted = await encryptJson(raw, passphrase);
      const fileName =
        tab === "list"
          ? `smartcart-liste-${selectedId.slice(-6)}.scbak`
          : `smartcart-recette-${selectedId.slice(-6)}.scbak`;

      await Share.share({
        title: fileName,
        message: encrypted,
      });

      onClose();
    } catch (err) {
      Alert.alert(
        "Erreur d'export",
        err instanceof Error ? err.message : "Une erreur est survenue.",
      );
    } finally {
      setLoading(false);
    }
  }

  const styles = makeStyles(colors, radius, shadow);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Header */}
          <Text style={styles.title}>Export partiel</Text>
          <Text style={styles.subtitle}>
            Exportez une seule liste ou recette pour la partager avec un autre utilisateur SmartCart.
          </Text>

          {/* Tab switcher */}
          <View style={styles.segRow}>
            {(["list", "recipe"] as Tab[]).map((t) => (
              <Pressable
                key={t}
                style={[styles.seg, tab === t && styles.segActive]}
                onPress={() => {
                  setTab(t);
                  setSelectedId(null);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t }}
                accessibilityLabel={t === "list" ? "Exporter une liste" : "Exporter une recette"}
              >
                <Text style={[styles.segText, tab === t && styles.segTextActive]}>
                  {t === "list" ? "📋 Liste" : "🍽️ Recette"}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Picker */}
          {fetchingData ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
          ) : items.length === 0 ? (
            <Text style={styles.empty}>
              {tab === "list" ? "Aucune liste disponible." : "Aucune recette disponible."}
            </Text>
          ) : (
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {items.map((item) => (
                <Pressable
                  key={item.id}
                  style={[styles.item, selectedId === item.id && styles.itemSelected]}
                  onPress={() => setSelectedId(selectedId === item.id ? null : item.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selectedId === item.id }}
                  accessibilityLabel={item.label}
                >
                  <View style={[styles.itemDot, { backgroundColor: item.color }]} />
                  <Text
                    style={[
                      styles.itemLabel,
                      selectedId === item.id && { color: colors.primary, fontFamily: FONTS.bodySemi },
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  {selectedId === item.id && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>
              ))}
            </ScrollView>
          )}

          {/* Phrase secrète utilisée */}
          <View style={styles.passphraseRow}>
            <Text style={styles.passphraseLabel}>🔑 Chiffrée avec :</Text>
            <Text style={styles.passphraseValue} numberOfLines={1}>
              {passphrase || "(aucune phrase secrète)"}
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable
              style={styles.cancelBtn}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Annuler"
            >
              <Text style={styles.cancelText}>Annuler</Text>
            </Pressable>
            <Pressable
              style={[styles.exportBtn, (!selectedId || loading) && styles.exportBtnDisabled]}
              onPress={handleExport}
              disabled={!selectedId || loading}
              accessibilityRole="button"
              accessibilityLabel="Exporter et partager"
              accessibilityState={{ disabled: !selectedId || loading }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.exportText}>📤 Exporter</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(
  colors: ReturnType<typeof useAppTheme>["colors"],
  radius: ReturnType<typeof useAppTheme>["radius"],
  shadow: ReturnType<typeof useAppTheme>["shadow"],
) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(10,37,64,0.42)",
      alignItems: "center",
      justifyContent: "center",
      padding: 20,
    },
    card: {
      width: "100%",
      maxHeight: "80%",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: 20,
      gap: 14,
      ...shadow.md,
    },
    title: { fontSize: 18, color: colors.text, fontFamily: FONTS.displayBold },
    subtitle: { fontSize: 13, color: colors.text2, lineHeight: 18, fontFamily: FONTS.body },
    segRow: {
      flexDirection: "row",
      gap: 8,
      backgroundColor: colors.surface3,
      padding: 4,
      borderRadius: radius.full,
    },
    seg: { flex: 1, paddingVertical: 10, borderRadius: radius.full, alignItems: "center" },
    segActive: {
      backgroundColor: colors.surface,
      shadowColor: "#000",
      shadowOpacity: 0.08,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    },
    segText: { color: colors.text2, fontFamily: FONTS.bodySemi, fontSize: 14 },
    segTextActive: { color: colors.primary },
    list: { maxHeight: 220 },
    empty: { color: colors.text2, textAlign: "center", paddingVertical: 24, fontFamily: FONTS.body },
    item: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 13,
      paddingHorizontal: 10,
      borderRadius: radius.md,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemSelected: { backgroundColor: colors.primary + "10", borderBottomColor: "transparent" },
    itemDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
    itemLabel: { flex: 1, color: colors.text, fontFamily: FONTS.body, fontSize: 15 },
    checkmark: { color: colors.primary, fontWeight: "800", fontSize: 14 },
    passphraseRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: colors.surface2,
      borderRadius: radius.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
    },
    passphraseLabel: { color: colors.text2, fontSize: 13, fontFamily: FONTS.body },
    passphraseValue: { flex: 1, color: colors.text, fontFamily: FONTS.bodySemi, fontSize: 13 },
    actions: { flexDirection: "row", gap: 10 },
    cancelBtn: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      alignItems: "center",
    },
    cancelText: { color: colors.text, fontFamily: FONTS.displaySemi, fontWeight: "800" },
    exportBtn: {
      flex: 2,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    exportBtnDisabled: { opacity: 0.45 },
    exportText: { color: "#fff", fontFamily: FONTS.displaySemi, fontWeight: "800" },
  });
}