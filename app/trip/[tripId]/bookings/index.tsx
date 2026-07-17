import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { listBookings } from "@/services/bookings";
import type { Booking } from "@/types/models";

export default function BookingsListScreen() {
  const tripId = useTripId();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setBookings(await listBookings(tripId));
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
        <ActivityIndicator color="#2F5D50" />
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
          Confirmed hotels, flights, and plans — picked from votes or added
          manually.
        </Text>

        {bookings.length === 0 ? (
          <View className="rounded-panel border border-line bg-card px-5 py-8">
            <Text className="font-display text-xl text-ink">Nothing booked yet</Text>
            <Text className="mt-2 font-sans text-base leading-6 text-muted">
              Confirm a proposal from Vote, or add a booking manually.
            </Text>
          </View>
        ) : (
          bookings.map((b) => (
            <View
              key={b.id}
              className="mb-4 rounded-panel border border-line bg-card p-4"
            >
              <Text className="font-sans text-xs uppercase tracking-wide text-muted">
                {b.type}
                {b.proposalId ? " · from vote" : ""}
              </Text>
              <Text className="mt-1 font-display text-xl text-ink">{b.title}</Text>
              {b.address ? (
                <Text className="mt-1 font-sans text-base text-muted">{b.address}</Text>
              ) : null}
              {b.confirmationNumber ? (
                <Text className="mt-1 font-sans text-sm text-ink">
                  Conf: {b.confirmationNumber}
                </Text>
              ) : null}
              {b.checkIn || b.checkOut ? (
                <Text className="mt-1 font-sans text-sm text-muted">
                  {[b.checkIn, b.checkOut].filter(Boolean).join(" → ")}
                </Text>
              ) : null}
              {b.number ? (
                <Text className="mt-1 font-sans text-sm text-muted">{b.number}</Text>
              ) : null}
              {b.cost != null ? (
                <Text className="mt-2 font-sans-medium text-base text-ink">
                  ${b.cost.toFixed(2)}
                </Text>
              ) : null}
              {b.comments.length > 0 ? (
                <Text className="mt-2 font-sans text-sm text-muted">
                  {b.comments.length} comment{b.comments.length === 1 ? "" : "s"}
                </Text>
              ) : null}
            </View>
          ))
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
