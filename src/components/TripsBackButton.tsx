import { Pressable } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BRAND } from "@/theme/palette";

/** Returns to the trip list so you can open or create another trip. */
export function TripsBackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to trips"
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace("/home");
      }}
      hitSlop={12}
      className="ml-1 mr-2 px-1 py-1"
    >
      <Ionicons name="chevron-back" size={26} color={BRAND.ink} />
    </Pressable>
  );
}
