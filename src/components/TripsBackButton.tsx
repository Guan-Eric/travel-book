import { Pressable } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

/** Returns to the trip list so you can open or create another trip. */
export function TripsBackButton() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back to trips"
      onPress={() => router.replace("/home")}
      hitSlop={12}
      className="ml-1 mr-2 px-1 py-1"
    >
      <Ionicons name="chevron-back" size={26} color="#1C1A17" />
    </Pressable>
  );
}
