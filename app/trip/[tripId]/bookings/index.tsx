import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { FilterDropdown } from "@/components/FilterDropdown";
import { InsetScreen } from "@/components/InsetScreen";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import {
  CATEGORY_OPTIONS,
  filterBookings,
} from "@/lib/filters";
import { routeLabel, sortLegsByDate, typeLabel } from "@/lib/legs";
import { itemIconName } from "@/lib/typeIcons";
import { listBookings } from "@/services/bookings";
import { getTrip } from "@/services/trips";
import type { Booking, ProposalType, TripLeg } from "@/types/models";
import { useAccentColor } from "@/providers/TripThemeProvider";

export default function BookingsListScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [legs, setLegs] = useState<TripLeg[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [types, setTypes] = useState<ProposalType[]>([]);
  const [legIds, setLegIds] = useState<string[]>([]);

  const visibleBookings = useMemo(
    () => filterBookings(bookings, types, legIds),
    [bookings, types, legIds]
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
      <InsetScreen top bottom={false}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={accent} />
        </View>
      </InsetScreen>
    );
  }

  return (
    <InsetScreen top bottom={false}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pb-28 pt-3"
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
        <Text className="mb-6 font-sans text-base leading-6 text-muted">
          Confirmed stays and plans — from votes or added manually.
        </Text>

        <View className="mb-5 flex-row flex-wrap gap-2">
          <FilterDropdown
            multiple
            title="Type"
            values={types}
            options={CATEGORY_OPTIONS}
            onChange={setTypes}
          />
          {legs.length > 0 ? (
            <FilterDropdown
              multiple
              title="City"
              values={legIds}
              options={sortLegsByDate(legs).map((leg) => ({
                value: leg.id,
                label: leg.city,
              }))}
              onChange={setLegIds}
            />
          ) : null}
        </View>

        {visibleBookings.length === 0 ? (
          <View className="rounded-[24px] bg-white px-5 py-10">
            <Text className="font-sans-bold text-xl text-ink">
              Nothing booked yet
            </Text>
            <Text className="mt-2 font-sans text-base leading-6 text-muted">
              Confirm a proposal from Vote, or add a booking manually.
            </Text>
          </View>
        ) : (
          visibleBookings.map((b) => {
            const route = routeLabel(legs, b);
            const when = [
              b.departureAt ?? b.checkIn,
              b.arrivalAt ?? b.checkOut,
            ]
              .filter(Boolean)
              .join(" → ");
            return (
              <Link
                key={b.id}
                href={`/trip/${tripId}/bookings/${b.id}`}
                asChild
              >
                <AnimatedPressable className="mb-3 overflow-hidden rounded-[24px] bg-white px-4 py-4">
                  <View className="flex-row items-start gap-4">
                    <View className="min-w-0 flex-1 justify-center py-0.5">
                      <Text className="font-sans-medium text-xs text-muted">
                        {typeLabel(b.type)}
                        {b.proposalId ? " · from vote" : ""}
                      </Text>
                      <Text
                        className="mt-1.5 font-sans-bold text-[20px] leading-7 text-ink"
                        numberOfLines={2}
                      >
                        {b.title}
                      </Text>
                      {route ? (
                        <Text className="mt-1 font-sans text-sm text-accent">
                          {route}
                        </Text>
                      ) : null}
                      {when ? (
                        <Text className="mt-1 font-sans text-sm text-muted">
                          {when}
                        </Text>
                      ) : null}
                      {b.cost != null ? (
                        <Text className="mt-2 font-sans-medium text-base text-ink">
                          ${b.cost.toFixed(0)}
                        </Text>
                      ) : null}
                    </View>
                    {b.link ? (
                      <LinkPreviewCard
                        tripId={tripId}
                        link={b.link}
                        compact
                        compactSize={132}
                      />
                    ) : (
                      <View className="h-[132px] w-[132px] items-center justify-center rounded-[20px] bg-accent-soft">
                        <Ionicons
                          name={itemIconName({
                            type: b.type,
                            title: b.title,
                            address: b.address,
                            number: b.number,
                          })}
                          size={28}
                          color={accent}
                        />
                      </View>
                    )}
                  </View>
                </AnimatedPressable>
              </Link>
            );
          })
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-canvas/95 px-5 pb-8 pt-3">
        <Link href={`/trip/${tripId}/bookings/new`} asChild>
          <Button label="Add booking" />
        </Link>
      </View>
    </InsetScreen>
  );
}
