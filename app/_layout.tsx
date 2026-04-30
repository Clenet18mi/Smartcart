import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { View } from "react-native";
import { Syne_700Bold, Syne_800ExtraBold } from "@expo-google-fonts/syne";
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from "@expo-google-fonts/dm-sans";

import { FeedbackProvider } from "@/components/feedback/FeedbackProvider";
import { AppThemeProvider } from "@/theme/ThemeProvider";

export default function RootLayout() {
  const [loaded] = useFonts({
    Syne_700Bold,
    Syne_800ExtraBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  if (!loaded) {
    return null;
  }

  return (
    <AppThemeProvider>
      <FeedbackProvider>
        <View style={{ flex: 1 }}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
        </View>
      </FeedbackProvider>
    </AppThemeProvider>
  );
}
