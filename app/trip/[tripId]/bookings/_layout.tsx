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
        headerBackTitle: "Booked",
        contentStyle: { backgroundColor: BRAND.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          title: "Booked",
        }}
      />
      <Stack.Screen name="[bookingId]" options={{ title: "" }} />
      <Stack.Screen
        name="new"
        options={{ title: "", animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="edit"
        options={{ title: "", animation: "slide_from_right" }}
      />
    </Stack>
  );
}
