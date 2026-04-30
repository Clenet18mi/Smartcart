import { Tabs } from "expo-router";

import { BottomTabs } from "@/components/BottomTabs";

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <BottomTabs {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="lists" options={{ title: "Listes" }} />
      <Tabs.Screen name="recipes" options={{ title: "Recettes" }} />
      <Tabs.Screen name="calendar" options={{ title: "Calendrier" }} />
      <Tabs.Screen name="profile" options={{ title: "Profil" }} />
    </Tabs>
  );
}
