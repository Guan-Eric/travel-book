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
        contentStyle: { backgroundColor: BRAND.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Proposals",
          headerLeft: () => null,
        }}
      />
      <Stack.Screen name="new" options={{ title: "New proposal" }} />
      <Stack.Screen name="[proposalId]" options={{ title: "Proposal" }} />
    </Stack>
  );
}
