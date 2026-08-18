import { Stack } from "expo-router";
import { BRAND } from "@/theme/palette";

export default function ExpensesStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: BRAND.canvas },
        headerTintColor: BRAND.ink,
        headerTitleStyle: { fontFamily: "DMSans_500Medium" },
        headerBackTitle: "Money",
        contentStyle: { backgroundColor: BRAND.canvas },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          title: "Money",
        }}
      />
      <Stack.Screen name="new" options={{ title: "" }} />
      <Stack.Screen name="[expenseId]" options={{ title: "" }} />
    </Stack>
  );
}
