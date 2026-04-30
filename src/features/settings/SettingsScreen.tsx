import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { Card } from "@/components/Card";
import { ToggleSwitch } from "@/components/ToggleSwitch";
import { Toast } from "@/components/Toast";
import { useGeminiKey } from "@/features/ai/useGeminiKey";
import { tokens } from "@/theme/tokens";

export default function SettingsScreen() {
  const [darkMode, setDarkMode] = useState(false);
  const { key, status, masked, setKey, testKey, removeKey, reveal, setReveal } = useGeminiKey();
  const statusTone = useMemo(() => (status === "valid" ? "success" : status === "invalid" ? "error" : "warning"), [status]);

  return (
    <View style={styles.page}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.label}>Mode sombre</Text>
              <Text style={styles.desc}>Basculer le thème de l'app</Text>
            </View>
            <ToggleSwitch value={darkMode} onChange={setDarkMode} />
          </View>
        </Card>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Intelligence Artificielle</Text>
          <Card>
            <Text style={styles.label}>Clé API Gemini</Text>
            <Text style={[styles.status, statusTone === "success" && styles.statusSuccess, statusTone === "error" && styles.statusError, statusTone === "warning" && styles.statusWarning]}>
              {status === "none" ? "Aucune clé configurée" : status === "valid" ? "Clé valide" : "Clé invalide"}
            </Text>
            <View style={styles.inputWrap}>
              <Text style={styles.keyIcon}>🔑</Text>
              <TextInput
                value={key}
                onChangeText={setKey}
                secureTextEntry={!reveal}
                placeholder="AIza…"
                placeholderTextColor={tokens.colors.text3}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable onPress={() => setReveal(!reveal)} style={styles.eyeBtn}><Text>{reveal ? "🙈" : "👁️"}</Text></Pressable>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={testKey} style={[styles.actionBtn, styles.primaryBtn, !key && styles.actionBtnDisabled]} disabled={!key}><Text style={styles.primaryBtnText}>Tester</Text></Pressable>
              <Pressable onPress={removeKey} style={[styles.actionBtn, styles.dangerBtn]}><Text style={styles.dangerBtnText}>Supprimer</Text></Pressable>
            </View>
            {!key ? <Toast message="Les fonctions IA sont désactivées tant qu'une clé n'est pas configurée." tone="warning" /> : null}
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tokens.colors.bg },
  content: { padding: 16, gap: 16 },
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
});
