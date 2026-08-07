import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CategoryChips } from "@/components/CategoryChips";
import { LegChips } from "@/components/LegChips";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import {
  filterBookings,
  type CategoryFilter,
  type LegFilter,
} from "@/lib/filters";
import { routeLabel, typeLabel } from "@/lib/legs";
import { listBookings } from "@/services/bookings";
import { getTrip } from "@/services/trips";
import type { Booking, TripLeg } from "@/types/models";
import { useAccentColor } from "@/providers/TripThemeProvider";

export default function BookingsListScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [legs, setLegs] = useState<TripLeg[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [legFilter, setLegFilter] = useState<LegFilter>("all");

  const visibleBookings = useMemo(
    () => filterBookings(bookings, category, legFilter),
    [bookings, category, legFilter]
  );

  const load = useCallback(async () => {
    const [nextBookings, trip] = await Promise.all([
      listBookings(tripId),
      getTrip(tripId),
    ]);
    setBookings(nextBookings);
    setLegs(trip?.legs ?? []);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(console.error)
        .finally(() => setLoading(false));
    }, [load])
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pb-28 pt-2"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <Text className="mb-4 font-sans text-base leading-6 text-muted">
          Confirmed hotels, transport, and plans — picked from votes or added
          manually.
        </Text>

        <CategoryChips value={category} onChange={setCategory} />
        <LegChips legs={legs} value={legFilter} onChange={setLegFilter} />

        {visibleBookings.length === 0 ? (
          <View className="rounded-panel border border-line bg-card px-5 py-8">
            <Text className="font-display text-xl text-ink">Nothing booked yet</Text>
            <Text className="mt-2 font-sans text-base leading-6 text-muted">
              Confirm a proposal from Vote, or add a booking manually.
            </Text>
          </View>
        ) : (
          visibleBookings.map((b) => {
            const route = routeLabel(legs, b);
            return (
              <Link
                key={b.id}
                href={`/trip/${tripId}/bookings/${b.id}`}
                asChild
              >
                <AnimatedPressable className="mb-4 rounded-panel border border-line bg-card p-4">
                  <Text className="font-sans text-xs uppercase tracking-wide text-muted">
                    {typeLabel(b.type)}
                    {b.proposalId ? " · from vote" : ""}
                  </Text>
                  <Text className="mt-1 font-display text-xl text-ink">
                    {b.title}
                  </Text>
                  {route ? (
                    <Text className="mt-1 font-sans text-sm text-accent">
                      {route}
                    </Text>
                  ) : null}
                  {b.address ? (
                    <Text className="mt-1 font-sans text-base text-muted">
                      {b.address}
                    </Text>
                  ) : null}
                  {b.checkIn ||
                  b.checkOut ||
                  b.departureAt ||
                  b.arrivalAt ? (
                    <Text className="mt-1 font-sans text-sm text-muted">
                      {[
                        b.departureAt ?? b.checkIn,
                        b.arrivalAt ?? b.checkOut,
                      ]
                        .filter(Boolean)
                        .join(" → ")}
                    </Text>
                  ) : null}
                  {b.cost != null ? (
                    <Text className="mt-2 font-sans-medium text-base text-ink">
                      ${b.cost.toFixed(2)}
                    </Text>
                  ) : null}
                  <Text className="mt-3 font-sans-medium text-sm text-accent">
                    View details →
                  </Text>
                </AnimatedPressable>
              </Link>
            );
          })
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 border-t border-line bg-canvas px-5 pb-8 pt-3">
        <Link href={`/trip/${tripId}/bookings/new`} asChild>
          <Button label="Add booking" />
        </Link>
      </View>
    </View>
  );
}
