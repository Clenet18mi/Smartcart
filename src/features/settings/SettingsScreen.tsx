import { useMemo, useState } from "react";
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
import { SheetModal } from "@/components/SheetModal";
import { Toast } from "@/components/Toast";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { exportAllData, importAllData, deleteAllData } from "@/db/repositories/dataRepository";
import { pickEncryptedBackup, shareEncryptedBackup } from "@/features/data/useBackup";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { useProfiles } from "@/features/profiles/useProfiles";
import { useAppTheme } from "@/theme/ThemeProvider";

export default function SettingsScreen() {
  const theme = useAppTheme();
  const { colors, radius, shadow } = theme;
  const { showToast } = useFeedback();
  const [backupPassphrase, setBackupPassphrase] = useState("smartcart");
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const { key, status, setKey, testKey, removeKey, reveal, setReveal } = useGeminiKey();
  const { profiles, activeProfileId, activate } = useProfiles();
  const { scheme, setScheme } = useAppTheme();

  const statusTone = useMemo(
    () =>
      status === "valid" ? "success" : status === "invalid" ? "error" : "warning",
    [status],
  );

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

  const styles = makeStyles(colors, radius, shadow);

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Profiles */}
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
                  style={[styles.profileChip, activeProfileId === profile.id && styles.profileChipActive]}
                >
                  <Text style={styles.profileAvatar}>{profile.avatar}</Text>
                  <Text style={styles.profileName}>{profile.name}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        </View>

        {/* Dark Mode */}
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

        {/* AI Key */}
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
          </Card>
        </View>

        {/* Data */}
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
          </Card>

          <Pressable
            style={styles.dangerZoneBtn}
            onPress={() => setShowDeleteAllModal(true)}
          >
            <Text style={styles.dangerZoneBtnText}>🗑️ Supprimer toutes les données</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Modal: Backup */}
      <SheetModal
        visible={showBackupModal}
        title="Sauvegarde locale"
        onClose={() => setShowBackupModal(false)}
      >
        <View style={{ gap: 12 }}>
          <Text style={{ color: colors.text2 }}>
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

      {/* Modal: Delete All Confirmation */}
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
    },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    rowText: { flex: 1 },
    label: { color: colors.text, fontWeight: "700" },
    desc: { color: colors.text2, marginTop: 4, fontSize: 12 },
    status: { marginTop: 8, fontWeight: "700", color: colors.text2 },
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
    input: { flex: 1, minHeight: 48, color: colors.text, fontWeight: "600" },
    eyeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
    actions: { flexDirection: "row", gap: 10, marginTop: 12 },
    actionBtn: { flex: 1, paddingVertical: 12, borderRadius: radius.full, alignItems: "center" },
    actionBtnDisabled: { opacity: 0.45 },
    primaryBtn: { backgroundColor: colors.primary },
    primaryBtnText: { color: "#fff", fontWeight: "800" },
    dangerBtn: { backgroundColor: colors.surface3 },
    dangerBtnText: { color: colors.error, fontWeight: "800" },
    profileRowWrap: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    profileChip: {
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      flexDirection: "row",
      gap: 8,
      alignItems: "center",
    },
    profileChipActive: {
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.primary,
    },
    profileAvatar: { fontSize: 16 },
    profileName: { color: colors.text, fontWeight: "700" },
    dataRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    dataLabel: { color: colors.text, fontWeight: "700" },
    dataDesc: { color: colors.text2, marginTop: 4, fontSize: 12 },
    dataChevron: { color: colors.text3, fontSize: 24 },
    dangerZoneBtn: {
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.error + "44",
      backgroundColor: colors.error + "11",
      paddingVertical: 14,
      alignItems: "center",
    },
    dangerZoneBtnText: { color: colors.error, fontWeight: "800" },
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
    modalTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
    modalDesc: { color: colors.text2, lineHeight: 22 },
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
    modalActions: { flexDirection: "row", gap: 10 },
    modalPrimary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    modalPrimaryText: { color: "#fff", fontWeight: "800" },
    modalSecondary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      alignItems: "center",
    },
    modalSecondaryText: { color: colors.text, fontWeight: "800" },
  });
}
