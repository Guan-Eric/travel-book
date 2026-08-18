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
        headerBackTitle: "Agenda",
        contentStyle: { backgroundColor: BRAND.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          title: "Agenda",
        }}
      />
      <Stack.Screen name="[bookingId]" options={{ title: "" }} />
      <Stack.Screen
        name="edit"
        options={{ title: "", animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="activity/[blockId]"
        options={{ title: "" }}
      />
    </Stack>
  );
}
