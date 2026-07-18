import { Stack } from "expo-router";
import { TripsBackButton } from "@/components/TripsBackButton";

export default function AgendaStackLayout() {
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
          title: "Agenda",
          headerLeft: () => <TripsBackButton />,
        }}
      />
      <Stack.Screen name="[bookingId]" options={{ title: "Booking details" }} />
      <Stack.Screen
        name="activity/[blockId]"
        options={{ title: "Activity details" }}
      />
    </Stack>
  );
}
