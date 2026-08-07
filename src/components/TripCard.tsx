import { Image, Text, View } from "react-native";
import { Link } from "expo-router";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { derivePalette } from "@/theme/palette";
import type { Trip } from "@/types/models";

export function TripCard({ trip }: { trip: Trip }) {
  const cities = trip.legs.map((l) => l.city).filter(Boolean).join(" · ");
  const dateLabel = trip.datesTbd
    ? "Dates TBD"
    : [trip.startDate, trip.endDate].filter(Boolean).join(" → ") || "No dates";
  const palette = derivePalette(trip.accentColor);

  return (
    <Link href={`/trip/${trip.id}`} asChild>
      <AnimatedPressable className="mb-4 overflow-hidden rounded-panel bg-card">
        {trip.coverPhotoUri ? (
          <Image
            source={{ uri: trip.coverPhotoUri }}
            className="h-44 w-full"
            resizeMode="cover"
          />
        ) : (
          <View className="h-44 w-full" style={{ backgroundColor: palette.accent }} />
        )}
        <View
          className="absolute left-0 top-0 h-1.5 w-full"
          style={{ backgroundColor: palette.accent }}
        />
        <View className="absolute bottom-0 left-0 right-0 bg-black/35 px-4 py-4">
          <Text className="font-display text-2xl text-white">{trip.name}</Text>
          <Text className="mt-1 font-sans text-sm text-white/85">
            {cities || "Add cities"} · {dateLabel}
          </Text>
        </View>
      </AnimatedPressable>
    </Link>
  );
}
