/**
 * SettingsScreen.tsx
 *
 * Nouvelles fonctionnalités ajoutées :
 *  - Feature 3 : Création et suppression de profils depuis l'UI
 *  - Feature 7 : Consultation et restauration des listes archivées
 *  - Feature 8 : Suggestions saisonnières IA (appel Gemini)
 */

import { useMemo, useState, useEffect } from "react";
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
import { SheetModal } from "@/components/SheetModal";
import { Toast } from "@/components/Toast";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { exportAllData, importAllData, deleteAllData } from "@/db/repositories/dataRepository";
import { pickEncryptedBackup, shareEncryptedBackup } from "@/features/data/useBackup";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { useProfiles } from "@/features/profiles/useProfiles";
import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";
import { getArchivedLists, type ListRecord } from "@/db/repositories/listsRepository";
import { restoreList, deleteListPermanently } from "@/db/repositories/listsCrud";
import { createProfile, deleteProfile } from "@/db/repositories/profilesRepository";
import { askSeasonalSuggestions } from "@/features/ai/aiService";
import { getSetting, setSetting } from "@/db/repositories/settingsRepository";

// ── Avatar options for profile creation ──────────────────────────────────────

const AVATAR_OPTIONS = ["👤", "👩", "👨", "🧒", "👧", "🧑", "👵", "👴", "🐱", "🌟"];
const COLOR_OPTIONS = ["#667eea", "#f5576c", "#43e97b", "#FF9500", "#4C6FFF", "#FF6B35", "#5AC8FA", "#34C759"];

// ── Component ─────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const theme = useAppTheme();
  const { colors, radius, shadow } = theme;
  const { showToast } = useFeedback();

  // AI key
  const { key, status, setKey, testKey, removeKey, reveal, setReveal } = useGeminiKey();
  const aiEnabled = status === "valid" && Boolean(key.trim());

  // AI categorization toggle (Feature #5)
  const [aiCatEnabled, setAiCatEnabled] = useState(true);
  useEffect(() => {
    void getSetting("ai_categorization_enabled").then((val) => {
      if (val !== null) setAiCatEnabled(val === "1");
    });
  }, []);

  // Profiles
  const { profiles, activeProfileId, activate, refresh: refreshProfiles } = useProfiles();

  // Theme
  const { scheme, setScheme } = useAppTheme();

  // Backup
  const [backupPassphrase, setBackupPassphrase] = useState("smartcart");
  const [showBackupModal, setShowBackupModal] = useState(false);

  // Delete all
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");

  // Feature 3: Profile creation
  const [showAddProfile, setShowAddProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState("");
  const [newProfileAvatar, setNewProfileAvatar] = useState("👤");
  const [newProfileColor, setNewProfileColor] = useState("#667eea");
  const [showDeleteProfile, setShowDeleteProfile] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState<string | null>(null);

  // Feature 7: Archived lists
  const [showArchived, setShowArchived] = useState(false);
  const [archivedLists, setArchivedLists] = useState<ListRecord[]>([]);
  const [loadingArchived, setLoadingArchived] = useState(false);

  // Feature 8: Seasonal suggestions
  const [showSeasonal, setShowSeasonal] = useState(false);
  const [seasonalLoading, setSeasonalLoading] = useState(false);
  const [seasonalAnswer, setSeasonalAnswer] = useState("");

  // ── Status ────────────────────────────────────────────────────────────────

  const statusTone = useMemo(
    () => (status === "valid" ? "success" : status === "invalid" ? "error" : "warning"),
    [status],
  );

  // ── Backup ────────────────────────────────────────────────────────────────

  async function exportBackup() {
    const data = await exportAllData();
    await shareEncryptedBackup(data, backupPassphrase);
    showToast("Export chiffré prêt", "success");
    setShowBackupModal(false);
  }

  async function importBackup() {
    const data = await pickEncryptedBackup(backupPassphrase);
    if (!data) return;
    await importAllData(data as Record<string, unknown[]>);
    showToast("Import terminé", "success");
    setShowBackupModal(false);
  }

  async function doDeleteAll() {
    if (deleteConfirmText !== "SUPPRIMER") return;
    await deleteAllData();
    setShowDeleteAllModal(false);
    setDeleteConfirmText("");
    showToast("Toutes les données ont été supprimées", "info");
  }

  // ── Feature 3: Profile CRUD ───────────────────────────────────────────────

  async function submitAddProfile() {
    const name = newProfileName.trim();
    if (!name) return;
    await createProfile(name, newProfileAvatar, newProfileColor);
    await refreshProfiles();
    setNewProfileName("");
    setNewProfileAvatar("👤");
    setNewProfileColor("#667eea");
    setShowAddProfile(false);
    showToast(`Profil « ${name} » créé`, "success");
  }

  function askDeleteProfile(profileId: string) {
    if (profiles.length <= 1) {
      showToast("Impossible de supprimer le dernier profil", "warning");
      return;
    }
    setProfileToDelete(profileId);
    setShowDeleteProfile(true);
  }

  async function confirmDeleteProfile() {
    if (!profileToDelete) return;
    await deleteProfile(profileToDelete);
    await refreshProfiles();
    setProfileToDelete(null);
    setShowDeleteProfile(false);
    showToast("Profil supprimé", "info");
  }

  // ── Feature 7: Archived lists ─────────────────────────────────────────────

  async function openArchived() {
    setLoadingArchived(true);
    setShowArchived(true);
    try {
      const lists = await getArchivedLists();
      setArchivedLists(lists);
    } finally {
      setLoadingArchived(false);
    }
  }

  async function handleRestoreList(id: string, name: string) {
    await restoreList(id);
    setArchivedLists((prev) => prev.filter((l) => l.id !== id));
    showToast(`« ${name} » restaurée`, "success");
  }

  async function handleDeleteListPermanently(id: string, name: string) {
    await deleteListPermanently(id);
    setArchivedLists((prev) => prev.filter((l) => l.id !== id));
    showToast(`« ${name} » supprimée définitivement`, "info");
  }

  // ── Feature 8: Seasonal suggestions ──────────────────────────────────────

  async function fetchSeasonalSuggestions() {
    if (!aiEnabled) {
      showToast("Configurez une clé Gemini dans les Paramètres", "warning");
      return;
    }
    setSeasonalLoading(true);
    setSeasonalAnswer("");
    try {
      const month = new Date().toLocaleString("fr-FR", { month: "long" });
      const answer = await askSeasonalSuggestions(key, month);
      setSeasonalAnswer(answer);
    } catch {
      showToast("Impossible de contacter Gemini", "error");
    } finally {
      setSeasonalLoading(false);
    }
  }

  // ── Styles ─────────────────────────────────────────────────────────────────

  const styles = makeStyles(colors, radius, shadow);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>

        {/* ── Profils ──────────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profils</Text>
          <Card>
            <View style={styles.profileRowWrap}>
              {profiles.map((profile) => (
                <Pressable
                  key={profile.id}
                  onPress={() => {
                    void activate(profile.id);
                    showToast(`Profil actif : ${profile.name}`, "success");
                  }}
                  onLongPress={() => askDeleteProfile(profile.id)}
                  style={[styles.profileChip, activeProfileId === profile.id && styles.profileChipActive]}
                >
                  <Text style={styles.profileAvatar}>{profile.avatar}</Text>
                  <Text style={styles.profileName}>{profile.name}</Text>
                  {profiles.length > 1 && (
                    <Pressable onPress={() => askDeleteProfile(profile.id)} hitSlop={6} style={styles.profileDeleteBtn}>
                      <Text style={styles.profileDeleteText}>✕</Text>
                    </Pressable>
                  )}
                </Pressable>
              ))}

              {/* Feature 3: Add profile button */}
              <Pressable style={styles.addProfileChip} onPress={() => setShowAddProfile(true)}>
                <Text style={styles.addProfileText}>+ Nouveau</Text>
              </Pressable>
            </View>
            <Text style={styles.profileHint}>Appuyez pour activer · ✕ pour supprimer</Text>
          </Card>
        </View>

        {/* ── Affichage ────────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Affichage</Text>
          <Card>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.label}>Mode sombre</Text>
                <Text style={styles.desc}>Basculer le thème de l'application</Text>
              </View>
              <Pressable
                onPress={() => void setScheme(scheme === "dark" ? "light" : "dark")}
                style={[styles.switch, scheme === "dark" && styles.switchOn]}
              >
                <View style={[styles.switchThumb, scheme === "dark" && styles.switchThumbOn]} />
              </Pressable>
            </View>
          </Card>
        </View>

        {/* ── Intelligence Artificielle ─────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Intelligence Artificielle</Text>
          <Card>
            <Text style={styles.label}>Clé API Gemini</Text>
            <Text
              style={[
                styles.status,
                statusTone === "success" && styles.statusSuccess,
                statusTone === "error" && styles.statusError,
                statusTone === "warning" && styles.statusWarning,
              ]}
            >
              {status === "none"
                ? "⚠️ Aucune clé configurée"
                : status === "valid"
                ? "✅ Clé valide"
                : "❌ Clé invalide"}
            </Text>
            <View style={styles.inputWrap}>
              <Text style={styles.keyIcon}>🔑</Text>
              <TextInput
                value={key}
                onChangeText={(v) => void setKey(v)}
                secureTextEntry={!reveal}
                placeholder="AIza…"
                placeholderTextColor={colors.text3}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable onPress={() => setReveal(!reveal)} style={styles.eyeBtn}>
                <Text>{reveal ? "🙈" : "👁️"}</Text>
              </Pressable>
            </View>
            <View style={styles.actions}>
              <Pressable
                onPress={() => void testKey()}
                style={[styles.actionBtn, styles.primaryBtn, !key && styles.actionBtnDisabled]}
                disabled={!key}
              >
                <Text style={styles.primaryBtnText}>Tester</Text>
              </Pressable>
              <Pressable onPress={() => void removeKey()} style={[styles.actionBtn, styles.dangerBtn]}>
                <Text style={styles.dangerBtnText}>Supprimer la clé</Text>
              </Pressable>
            </View>
            {!key ? (
              <Toast
                message="Les fonctions IA sont désactivées tant qu'une clé n'est pas configurée."
                tone="warning"
              />
            ) : null}

            {/* Feature #5: AI categorization toggle */}
            {aiEnabled && (
              <View style={styles.row}>
                <View style={styles.rowText}>
                  <Text style={styles.label}>Catégorisation automatique</Text>
                  <Text style={styles.desc}>Classifie les articles ajoutés via Gemini</Text>
                </View>
                <Pressable
                  onPress={() => {
                    const next = !aiCatEnabled;
                    setAiCatEnabled(next);
                    void setSetting("ai_categorization_enabled", next ? "1" : "0");
                  }}
                  style={[styles.switch, aiCatEnabled && styles.switchOn]}
                  accessibilityLabel="Activer la catégorisation automatique par IA"
                  accessibilityRole="switch"
                  accessibilityState={{ checked: aiCatEnabled }}
                >
                  <View style={[styles.switchThumb, aiCatEnabled && styles.switchThumbOn]} />
                </Pressable>
              </View>
            )}
          </Card>
          <Pressable
            style={[styles.seasonalBtn, !aiEnabled && styles.seasonalBtnDisabled]}
            onPress={() => { setShowSeasonal(true); void fetchSeasonalSuggestions(); }}
          >
            <Text style={[styles.seasonalBtnText, !aiEnabled && { color: colors.text3 }]}>
              🌱 Suggestions de saison IA
            </Text>
          </Pressable>
        </View>

        {/* ── Données ──────────────────────────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Données</Text>
          <Card>
            <Pressable style={styles.dataRow} onPress={() => setShowBackupModal(true)}>
              <View>
                <Text style={styles.dataLabel}>Export / Import chiffré</Text>
                <Text style={styles.dataDesc}>Sauvegarde JSON AES locale</Text>
              </View>
              <Text style={styles.dataChevron}>›</Text>
            </Pressable>

            {/* Feature 7: archived lists */}
            <View style={styles.dataDivider} />
            <Pressable style={styles.dataRow} onPress={() => void openArchived()}>
              <View>
                <Text style={styles.dataLabel}>Listes archivées</Text>
                <Text style={styles.dataDesc}>Consulter et restaurer les listes supprimées</Text>
              </View>
              <Text style={styles.dataChevron}>›</Text>
            </Pressable>
          </Card>

          <Pressable
            style={styles.dangerZoneBtn}
            onPress={() => setShowDeleteAllModal(true)}
          >
            <Text style={styles.dangerZoneBtnText}>🗑️ Supprimer toutes les données</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* ── Modal: Add Profile (Feature 3) ──────────────────────────────── */}
      <Modal
        visible={showAddProfile}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddProfile(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Nouveau profil</Text>

            <TextInput
              value={newProfileName}
              onChangeText={setNewProfileName}
              placeholder="Prénom ou surnom"
              placeholderTextColor={colors.text3}
              style={styles.modalInput}
              autoFocus
            />

            <Text style={styles.pickerLabel}>Avatar</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.avatarScroll}>
              {AVATAR_OPTIONS.map((emoji) => (
                <Pressable
                  key={emoji}
                  onPress={() => setNewProfileAvatar(emoji)}
                  style={[styles.avatarOption, newProfileAvatar === emoji && styles.avatarOptionActive]}
                >
                  <Text style={styles.avatarEmoji}>{emoji}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.pickerLabel}>Couleur</Text>
            <View style={styles.colorRow}>
              {COLOR_OPTIONS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => setNewProfileColor(color)}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: color },
                    newProfileColor === color && styles.colorSwatchActive,
                  ]}
                />
              ))}
            </View>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowAddProfile(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={submitAddProfile}
                style={[styles.modalPrimary, !newProfileName.trim() && { opacity: 0.45 }]}
                disabled={!newProfileName.trim()}
              >
                <Text style={styles.modalPrimaryText}>Créer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Delete Profile confirm (Feature 3) ────────────────────── */}
      <Modal
        visible={showDeleteProfile}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteProfile(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Supprimer le profil ?</Text>
            <Text style={styles.modalDesc}>
              {profiles.find((p) => p.id === profileToDelete)
                ? `« ${profiles.find((p) => p.id === profileToDelete)!.name} » sera supprimé. Les articles qui lui sont assignés seront désassignés.`
                : ""}
            </Text>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowDeleteProfile(false)} style={styles.modalSecondary}>
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable onPress={confirmDeleteProfile} style={[styles.modalPrimary, { backgroundColor: colors.error }]}>
                <Text style={styles.modalPrimaryText}>Supprimer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Archived Lists (Feature 7) ────────────────────────────── */}
      <SheetModal
        visible={showArchived}
        title="Listes archivées"
        onClose={() => setShowArchived(false)}
      >
        {loadingArchived ? (
          <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
        ) : archivedLists.length === 0 ? (
          <Text style={{ color: colors.text2, textAlign: "center", paddingVertical: 24, fontFamily: FONTS.body }}>
            Aucune liste archivée.
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {archivedLists.map((list) => (
              <View key={list.id} style={styles.archivedRow}>
                <View style={[styles.archivedDot, { backgroundColor: list.color }]} />
                <Text style={styles.archivedName} numberOfLines={1}>{list.name}</Text>
                <Pressable
                  onPress={() => void handleRestoreList(list.id, list.name)}
                  style={styles.restoreBtn}
                >
                  <Text style={styles.restoreBtnText}>Restaurer</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleDeleteListPermanently(list.id, list.name)}
                  style={styles.archiveDeleteBtn}
                >
                  <Text style={styles.archiveDeleteText}>🗑️</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </SheetModal>

      {/* ── Modal: Seasonal Suggestions (Feature 8) ──────────────────────── */}
      <Modal
        visible={showSeasonal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSeasonal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { maxHeight: "80%" }]}>
            <Text style={styles.modalTitle}>🌱 Produits de saison</Text>
            <Text style={styles.modalDesc}>
              {new Date().toLocaleString("fr-FR", { month: "long", year: "numeric" })}
            </Text>

            {seasonalLoading ? (
              <View style={styles.seasonalLoader}>
                <ActivityIndicator color={colors.primary} size="large" />
                <Text style={styles.seasonalLoaderText}>Gemini analyse la saison…</Text>
              </View>
            ) : seasonalAnswer ? (
              <ScrollView style={styles.seasonalAnswer}>
                <Text style={styles.seasonalAnswerText}>{seasonalAnswer}</Text>
              </ScrollView>
            ) : !aiEnabled ? (
              <Text style={{ color: colors.warning, fontFamily: FONTS.body }}>
                ⚠️ Configurez une clé Gemini dans les Paramètres pour utiliser cette fonctionnalité.
              </Text>
            ) : null}

            <Pressable onPress={() => setShowSeasonal(false)} style={styles.modalSecondary}>
              <Text style={styles.modalSecondaryText}>Fermer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ── Modal: Backup ─────────────────────────────────────────────────── */}
      <SheetModal
        visible={showBackupModal}
        title="Sauvegarde locale"
        onClose={() => setShowBackupModal(false)}
      >
        <View style={{ gap: 12 }}>
          <Text style={{ color: colors.text2, fontFamily: FONTS.body }}>
            Saisissez une phrase secrète pour chiffrer (AES) votre export.
          </Text>
          <TextInput
            value={backupPassphrase}
            onChangeText={setBackupPassphrase}
            placeholder="Phrase secrète"
            style={styles.modalInput}
            placeholderTextColor={colors.text3}
            secureTextEntry
          />
          <View style={styles.modalActions}>
            <Pressable onPress={exportBackup} style={styles.modalPrimary}>
              <Text style={styles.modalPrimaryText}>📤 Exporter</Text>
            </Pressable>
            <Pressable onPress={importBackup} style={styles.modalSecondary}>
              <Text style={styles.modalSecondaryText}>📥 Importer</Text>
            </Pressable>
          </View>
        </View>
      </SheetModal>

      {/* ── Modal: Delete All Confirmation ───────────────────────────────── */}
      <Modal
        visible={showDeleteAllModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteAllModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>⚠️ Supprimer toutes les données ?</Text>
            <Text style={styles.modalDesc}>
              Cette action est <Text style={{ fontWeight: "900", color: colors.error }}>irréversible</Text>.
              Toutes vos listes, articles, recettes, repas planifiés et profils seront définitivement supprimés.
            </Text>
            <Text style={styles.modalDesc}>
              Tapez <Text style={{ fontWeight: "900", color: colors.error }}>SUPPRIMER</Text> pour confirmer :
            </Text>
            <TextInput
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              placeholder="SUPPRIMER"
              style={[styles.modalInput, { borderColor: deleteConfirmText === "SUPPRIMER" ? colors.error : colors.border }]}
              placeholderTextColor={colors.text3}
              autoCapitalize="characters"
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => { setShowDeleteAllModal(false); setDeleteConfirmText(""); }}
                style={styles.modalSecondary}
              >
                <Text style={styles.modalSecondaryText}>Annuler</Text>
              </Pressable>
              <Pressable
                onPress={doDeleteAll}
                style={[
                  styles.modalPrimary,
                  { backgroundColor: colors.error },
                  deleteConfirmText !== "SUPPRIMER" && { opacity: 0.45 },
                ]}
                disabled={deleteConfirmText !== "SUPPRIMER"}
              >
                <Text style={styles.modalPrimaryText}>Tout supprimer</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

function makeStyles(
  colors: ReturnType<typeof useAppTheme>["colors"],
  radius: ReturnType<typeof useAppTheme>["radius"],
  shadow: ReturnType<typeof useAppTheme>["shadow"],
) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.bg },
    content: { padding: 16, gap: 16, paddingBottom: 32 },
    section: { gap: 10 },
    sectionTitle: {
      fontSize: 11,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 1.2,
      color: colors.text2,
      marginLeft: 4,
      fontFamily: FONTS.displayBold,
    },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    rowText: { flex: 1 },
    label: { color: colors.text, fontWeight: "700", fontFamily: FONTS.bodySemi },
    desc: { color: colors.text2, marginTop: 4, fontSize: 12, fontFamily: FONTS.body },
    status: { marginTop: 8, fontWeight: "700", color: colors.text2, fontFamily: FONTS.bodySemi },
    statusSuccess: { color: colors.success },
    statusWarning: { color: colors.warning },
    statusError: { color: colors.error },
    inputWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 16,
      backgroundColor: colors.surface2,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 12,
    },
    keyIcon: { fontSize: 13 },
    input: { flex: 1, minHeight: 48, color: colors.text, fontWeight: "600", fontFamily: FONTS.bodySemi },
    eyeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
    actions: { flexDirection: "row", gap: 10, marginTop: 12 },
    actionBtn: { flex: 1, paddingVertical: 12, borderRadius: radius.full, alignItems: "center" },
    actionBtnDisabled: { opacity: 0.45 },
    primaryBtn: { backgroundColor: colors.primary },
    primaryBtnText: { color: "#fff", fontWeight: "800", fontFamily: FONTS.displaySemi },
    dangerBtn: { backgroundColor: colors.surface3 },
    dangerBtnText: { color: colors.error, fontWeight: "800", fontFamily: FONTS.displaySemi },
    // Profiles
    profileRowWrap: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    profileHint: { color: colors.text3, fontSize: 11, marginTop: 10, fontFamily: FONTS.body },
    profileChip: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      flexDirection: "row",
      gap: 6,
      alignItems: "center",
    },
    profileChipActive: {
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.primary,
    },
    profileAvatar: { fontSize: 16 },
    profileName: { color: colors.text, fontWeight: "700", fontFamily: FONTS.bodySemi },
    profileDeleteBtn: { marginLeft: 2, padding: 2 },
    profileDeleteText: { color: colors.text3, fontSize: 11, fontWeight: "800" },
    addProfileChip: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: radius.full,
      borderWidth: 1.5,
      borderColor: colors.primary,
      borderStyle: "dashed",
      backgroundColor: colors.primary + "10",
    },
    addProfileText: { color: colors.primary, fontWeight: "800", fontFamily: FONTS.displaySemi },
    // Data section
    dataRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    dataLabel: { color: colors.text, fontWeight: "700", fontFamily: FONTS.bodySemi },
    dataDesc: { color: colors.text2, marginTop: 4, fontSize: 12, fontFamily: FONTS.body },
    dataChevron: { color: colors.text3, fontSize: 24 },
    dataDivider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
    dangerZoneBtn: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.error + "44",
      backgroundColor: colors.error + "11",
      paddingVertical: 14,
      alignItems: "center",
    },
    dangerZoneBtnText: { color: colors.error, fontWeight: "800", fontFamily: FONTS.displaySemi },
    // Switch
    switch: {
      width: 52,
      height: 32,
      borderRadius: 999,
      backgroundColor: colors.surface3,
      padding: 3,
      justifyContent: "center",
    },
    switchOn: { backgroundColor: colors.primary },
    switchThumb: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: colors.surface,
      transform: [{ translateX: 0 }],
    },
    switchThumbOn: { transform: [{ translateX: 20 }] },
    // Seasonal
    seasonalBtn: {
      borderRadius: radius.full,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.primary,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 4,
    },
    seasonalBtnDisabled: { borderColor: colors.border },
    seasonalBtnText: { color: colors.primary, fontWeight: "800", fontSize: 14, fontFamily: FONTS.displaySemi },
    seasonalLoader: { alignItems: "center", gap: 12, paddingVertical: 20 },
    seasonalLoaderText: { color: colors.text2, fontFamily: FONTS.body },
    seasonalAnswer: { maxHeight: 300, backgroundColor: colors.surface2, borderRadius: radius.md, padding: 12 },
    seasonalAnswerText: { color: colors.text, lineHeight: 22, fontSize: 14, fontFamily: FONTS.body },
    // Archived lists
    archivedRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    archivedDot: { width: 12, height: 12, borderRadius: 6, flexShrink: 0 },
    archivedName: { flex: 1, color: colors.text, fontWeight: "600", fontFamily: FONTS.bodySemi },
    restoreBtn: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
    },
    restoreBtnText: { color: "#fff", fontWeight: "800", fontSize: 12, fontFamily: FONTS.displaySemi },
    archiveDeleteBtn: { padding: 6 },
    archiveDeleteText: { fontSize: 16 },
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
    modalDesc: { color: colors.text2, lineHeight: 22, fontFamily: FONTS.body },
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
    modalActions: { flexDirection: "row", gap: 10 },
    modalPrimary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    modalPrimaryText: { color: "#fff", fontWeight: "800", fontFamily: FONTS.displaySemi },
    modalSecondary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      alignItems: "center",
    },
    modalSecondaryText: { color: colors.text, fontWeight: "800", fontFamily: FONTS.displaySemi },
    // Profile creation
    pickerLabel: { color: colors.text2, fontSize: 13, fontWeight: "700", fontFamily: FONTS.bodySemi },
    avatarScroll: { flexDirection: "row" },
    avatarOption: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 8,
      backgroundColor: colors.surface3,
      borderWidth: 2,
      borderColor: "transparent",
    },
    avatarOptionActive: { borderColor: colors.primary, backgroundColor: colors.primary + "18" },
    avatarEmoji: { fontSize: 22 },
    colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    colorSwatch: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 2,
      borderColor: "transparent",
    },
    colorSwatchActive: { borderColor: colors.text, transform: [{ scale: 1.15 }] },
  });
}