import { Stack } from "expo-router";
import { BRAND } from "@/theme/palette";

export default function ProposalsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: BRAND.canvas },
        headerTintColor: BRAND.ink,
        headerTitleStyle: { fontFamily: "DMSans_500Medium" },
        headerBackTitle: "Vote",
        contentStyle: { backgroundColor: BRAND.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          title: "Vote",
        }}
      />
      <Stack.Screen name="new" options={{ title: "" }} />
      <Stack.Screen name="[proposalId]" options={{ title: "" }} />
    </Stack>
  );
}
