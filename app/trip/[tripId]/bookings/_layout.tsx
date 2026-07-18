import { Stack } from "expo-router";
import { TripsBackButton } from "@/components/TripsBackButton";

export default function BookingsStackLayout() {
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
          title: "Booked",
          headerLeft: () => <TripsBackButton />,
        }}
      />
      <Stack.Screen name="new" options={{ title: "Add booking" }} />
      <Stack.Screen name="edit" options={{ title: "Edit booking" }} />
      <Stack.Screen name="[bookingId]" options={{ title: "Booking details" }} />
    </Stack>
  );
}
