import { Stack } from "expo-router";
import { TripsBackButton } from "@/components/TripsBackButton";

export default function ProposalsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: "#F7F5F2" },
        headerTintColor: "#1C1A17",
        headerTitleStyle: { fontFamily: "DMSans_500Medium" },
        contentStyle: { backgroundColor: "#F7F5F2" },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Proposals",
          headerLeft: () => <TripsBackButton />,
        }}
      />
      <Stack.Screen name="new" options={{ title: "New proposal" }} />
      <Stack.Screen name="[proposalId]" options={{ title: "Proposal" }} />
    </Stack>
  );
}
