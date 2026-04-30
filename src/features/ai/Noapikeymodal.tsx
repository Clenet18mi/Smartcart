/**
 * NoApiKeyModal.tsx
 *
 * Modal affiché lorsqu'une fonctionnalité IA est demandée mais qu'aucune
 * clé Gemini n'est configurée. Propose d'aller dans les Paramètres ou
 * d'annuler.
 */

import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";

import { useAppTheme } from "@/theme/ThemeProvider";
import { FONTS } from "@/theme/tokens";

type Props = {
  visible: boolean | undefined;
  onClose: () => void;
};

export function NoApiKeyModal({ visible, onClose }: Props) {
  const { colors, radius, shadow } = useAppTheme();
  const router = useRouter();
  const styles = makeStyles(colors, radius, shadow);

  function goToSettings() {
    onClose();
    router.navigate("/(tabs)/profile");
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.emoji}>🔑</Text>
          <Text style={styles.title}>Clé API requise</Text>
          <Text style={styles.body}>
            Les fonctions d'intelligence artificielle nécessitent une clé API
            Gemini. Configurez-la dans l'onglet{" "}
            <Text style={styles.bold}>Profil → Paramètres IA</Text>.
          </Text>
          <View style={styles.actions}>
            <Pressable style={styles.secondary} onPress={onClose}>
              <Text style={styles.secondaryText}>Plus tard</Text>
            </Pressable>
            <Pressable style={styles.primary} onPress={goToSettings}>
              <Text style={styles.primaryText}>Configurer</Text>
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
      backgroundColor: "rgba(10,37,64,0.45)",
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    card: {
      width: "100%",
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: 24,
      gap: 12,
      alignItems: "center",
      ...shadow.md,
    },
    emoji: { fontSize: 40 },
    title: {
      fontSize: 20,
      fontWeight: "800",
      color: colors.text,
      fontFamily: FONTS.displayBold,
      textAlign: "center",
    },
    body: {
      color: colors.text2,
      lineHeight: 22,
      textAlign: "center",
      fontFamily: FONTS.body,
    },
    bold: { fontWeight: "800", color: colors.text, fontFamily: FONTS.bodySemi },
    actions: { flexDirection: "row", gap: 10, width: "100%", marginTop: 4 },
    secondary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.surface3,
      alignItems: "center",
    },
    secondaryText: {
      color: colors.text,
      fontWeight: "800",
      fontFamily: FONTS.displaySemi,
    },
    primary: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: radius.full,
      backgroundColor: colors.primary,
      alignItems: "center",
    },
    primaryText: { color: "#fff", fontWeight: "800", fontFamily: FONTS.displaySemi },
  });
}