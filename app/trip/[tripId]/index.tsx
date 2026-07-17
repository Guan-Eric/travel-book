import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, Stack } from "expo-router";
import { Button } from "@/components/ui";
import { getTrip } from "@/services/trips";
import type { Trip } from "@/types/models";

export default function TripOverviewScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!tripId) return;
    setLoading(true);
    const data = await getTrip(tripId);
    setTrip(data);
    setLoading(false);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#2F5D50" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="font-display text-xl text-ink">Trip not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: trip.name }} />
      <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
        <Text className="font-display text-3xl text-ink">{trip.name}</Text>
        <Text className="mt-2 font-sans text-base capitalize text-muted">
          {trip.status} · {trip.members.length} member
          {trip.members.length === 1 ? "" : "s"}
        </Text>

        <View className="mt-6 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Invite code
          </Text>
          <Text className="mt-2 font-display text-2xl text-ink">{trip.inviteCode}</Text>
          <Text className="mt-2 font-sans text-sm leading-5 text-muted">
            Share this code so friends can join as editors.
          </Text>
          <View className="mt-4">
            <Button
              label="Share invite"
              variant="secondary"
              onPress={() =>
                Share.share({
                  message: `Join my trip "${trip.name}" on Travel Book with code ${trip.inviteCode}`,
                })
              }
            />
          </View>
        </View>

        <View className="mt-5 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Legs
          </Text>
          {trip.legs.length === 0 ? (
            <Text className="mt-2 font-sans text-base text-muted">No cities yet</Text>
          ) : (
            trip.legs.map((leg) => (
              <Text key={leg.id} className="mt-2 font-sans text-base text-ink">
                {leg.city}
              </Text>
            ))
          )}
        </View>

        <View className="mt-5 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Members
          </Text>
          {trip.members.map((m) => (
            <View key={m.uid} className="mt-3 flex-row items-center justify-between">
              <Text className="font-sans text-base text-ink">{m.displayName}</Text>
              <Text className="font-sans text-sm capitalize text-muted">{m.role}</Text>
            </View>
          ))}
        </View>

        <View className="mt-5 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Balances
          </Text>
          {trip.balances.length === 0 ? (
            <Text className="mt-2 font-sans text-base text-muted">
              Settled up — no open debts.
            </Text>
          ) : (
            trip.balances.map((b, idx) => {
              const from =
                trip.members.find((m) => m.uid === b.fromUid)?.displayName ?? "Someone";
              const to =
                trip.members.find((m) => m.uid === b.toUid)?.displayName ?? "Someone";
              return (
                <Text key={`${b.fromUid}-${b.toUid}-${idx}`} className="mt-2 font-sans text-base text-ink">
                  {from} owes {to} ${b.amount.toFixed(2)}
                </Text>
              );
            })
          )}
        </View>

        <Pressable onPress={load} className="mt-6">
          <Text className="text-center font-sans text-sm text-muted">Refresh</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}
