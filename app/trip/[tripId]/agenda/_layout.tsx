import { Stack } from "expo-router";
import { BRAND } from "@/theme/palette";

export default function AgendaStackLayout() {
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
          title: "Agenda",
          headerLeft: () => null,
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
