import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { SheetModal } from "@/components/SheetModal";
import { Toast } from "@/components/Toast";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { exportAllData, importAllData } from "@/db/repositories/dataRepository";
import { pickEncryptedBackup, shareEncryptedBackup } from "@/features/data/useBackup";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { useProfiles } from "@/features/profiles/useProfiles";
import { useAppTheme } from "@/theme/ThemeProvider";
import { tokens } from "@/theme/tokens";

export default function SettingsScreen() {
  const { showToast } = useFeedback();
  const [backupPassphrase, setBackupPassphrase] = useState("smartcart");
  const [showBackupModal, setShowBackupModal] = useState(false);
  const { key, status, setKey, testKey, removeKey, reveal, setReveal } = useGeminiKey();
  const { profiles, activeProfileId, activate } = useProfiles();
  const { scheme, setScheme } = useAppTheme();
  const statusTone = useMemo(() => (status === "valid" ? "success" : status === "invalid" ? "error" : "warning"), [status]);

  async function exportBackup() {
    const data = await exportAllData();
    await shareEncryptedBackup(data, backupPassphrase);
    showToast("Export chiffré prêt", "success");
  }

  async function importBackup() {
    const data = await pickEncryptedBackup(backupPassphrase);
    if (!data) return;
    await importAllData(data as Record<string, unknown[]>);
    showToast("Import terminé", "success");
  }

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profils</Text>
          <Card>
            <View style={styles.profileRowWrap}>
              {profiles.map((profile) => (
                <Pressable key={profile.id} onPress={() => activate(profile.id)} style={[styles.profileChip, activeProfileId === profile.id && styles.profileChipActive]}>
                  <Text style={styles.profileAvatar}>{profile.avatar}</Text>
                  <Text style={styles.profileName}>{profile.name}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Affichage</Text>
          <Card>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.label}>Mode sombre</Text>
                <Text style={styles.desc}>Basculer le thème de l'app</Text>
              </View>
              <Pressable onPress={() => setScheme(scheme === "dark" ? "light" : "dark")} style={[styles.switch, scheme === "dark" && styles.switchOn]}>
                <View style={[styles.switchThumb, scheme === "dark" && styles.switchThumbOn]} />
              </Pressable>
            </View>
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Intelligence Artificielle</Text>
          <Card>
            <Text style={styles.label}>Clé API Gemini</Text>
            <Text style={[styles.status, statusTone === "success" && styles.statusSuccess, statusTone === "error" && styles.statusError, statusTone === "warning" && styles.statusWarning]}>
              {status === "none" ? "Aucune clé configurée" : status === "valid" ? "Clé valide" : "Clé invalide"}
            </Text>
            <View style={styles.inputWrap}>
              <Text style={styles.keyIcon}>🔑</Text>
              <TextInput value={key} onChangeText={setKey} secureTextEntry={!reveal} placeholder="AIza…" placeholderTextColor={tokens.colors.text3} style={styles.input} autoCapitalize="none" autoCorrect={false} />
              <Pressable onPress={() => setReveal(!reveal)} style={styles.eyeBtn}><Text>{reveal ? "🙈" : "👁️"}</Text></Pressable>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={testKey} style={[styles.actionBtn, styles.primaryBtn, !key && styles.actionBtnDisabled]} disabled={!key}><Text style={styles.primaryBtnText}>Tester</Text></Pressable>
              <Pressable onPress={removeKey} style={[styles.actionBtn, styles.dangerBtn]}><Text style={styles.dangerBtnText}>Supprimer</Text></Pressable>
            </View>
            {!key ? <Toast message="Les fonctions IA sont désactivées tant qu'une clé n'est pas configurée." tone="warning" /> : null}
          </Card>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Données</Text>
          <Card>
            <Pressable style={styles.dataRow} onPress={() => setShowBackupModal(true)}>
              <View>
                <Text style={styles.dataLabel}>Export / Import chiffré</Text>
                <Text style={styles.dataDesc}>JSON AES local</Text>
              </View>
              <Text style={styles.dataChevron}>›</Text>
            </Pressable>
          </Card>
        </View>
      </ScrollView>

      <SheetModal visible={showBackupModal} title="Sauvegarde locale" onClose={() => setShowBackupModal(false)}>
        <View style={{ gap: 12 }}>
          <TextInput value={backupPassphrase} onChangeText={setBackupPassphrase} placeholder="Passphrase" style={styles.modalInput} placeholderTextColor={tokens.colors.text3} secureTextEntry />
          <View style={styles.modalActions}>
            <Pressable onPress={exportBackup} style={styles.modalPrimary}><Text style={styles.modalPrimaryText}>Exporter</Text></Pressable>
            <Pressable onPress={importBackup} style={styles.modalSecondary}><Text style={styles.modalSecondaryText}>Importer</Text></Pressable>
          </View>
        </View>
      </SheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 11, fontWeight: "800", textTransform: "uppercase", letterSpacing: 1.2, color: tokens.colors.text2, marginLeft: 4 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  rowText: { flex: 1 },
  label: { color: tokens.colors.text, fontWeight: "700" },
  desc: { color: tokens.colors.text2, marginTop: 4, fontSize: 12 },
  status: { marginTop: 8, fontWeight: "700", color: tokens.colors.text2 },
  statusSuccess: { color: tokens.colors.success },
  statusWarning: { color: tokens.colors.warning },
  statusError: { color: tokens.colors.error },
  inputWrap: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16, backgroundColor: tokens.colors.surface2, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.colors.border, paddingHorizontal: 12 },
  keyIcon: { fontSize: 13 },
  input: { flex: 1, minHeight: 48, color: tokens.colors.text, fontWeight: "600" },
  eyeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, alignItems: "center" },
  actionBtnDisabled: { opacity: 0.45 },
  primaryBtn: { backgroundColor: tokens.colors.primary },
  primaryBtnText: { color: tokens.colors.textInv, fontWeight: "800" },
  dangerBtn: { backgroundColor: tokens.colors.surface3 },
  dangerBtnText: { color: tokens.colors.error, fontWeight: "800" },
  profileRowWrap: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  profileChip: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, flexDirection: "row", gap: 8, alignItems: "center" },
  profileChipActive: { backgroundColor: tokens.colors.surface, borderWidth: 1, borderColor: tokens.colors.primary },
  profileAvatar: { fontSize: 16 },
  profileName: { color: tokens.colors.text, fontWeight: "700" },
  dataRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dataLabel: { color: tokens.colors.text, fontWeight: "700" },
  dataDesc: { color: tokens.colors.text2, marginTop: 4, fontSize: 12 },
  dataChevron: { color: tokens.colors.text3, fontSize: 24 },
  modalInput: { minHeight: 48, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.colors.border, backgroundColor: tokens.colors.surface2, paddingHorizontal: 14, color: tokens.colors.text },
  modalActions: { flexDirection: "row", gap: 10 },
  modalPrimary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.primary, alignItems: "center" },
  modalPrimaryText: { color: tokens.colors.textInv, fontWeight: "800" },
  modalSecondary: { flex: 1, paddingVertical: 12, borderRadius: tokens.radius.full, backgroundColor: tokens.colors.surface3, alignItems: "center" },
  modalSecondaryText: { color: tokens.colors.text, fontWeight: "800" },
  switch: { width: 52, height: 32, borderRadius: 999, backgroundColor: tokens.colors.surface3, padding: 3, justifyContent: "center" },
  switchOn: { backgroundColor: tokens.colors.primary },
  switchThumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.colors.surface, transform: [{ translateX: 0 }] },
  switchThumbOn: { transform: [{ translateX: 20 }] },
});
