import { Stack } from "expo-router";
import { BRAND } from "@/theme/palette";

export default function BookingsStackLayout() {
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
          title: "Booked",
          headerLeft: () => null,
        }}
      />
      <Stack.Screen name="new" options={{ title: "Add booking" }} />
      <Stack.Screen name="edit" options={{ title: "Edit booking" }} />
      <Stack.Screen name="[bookingId]" options={{ title: "Booking details" }} />
    </Stack>
  );
}
