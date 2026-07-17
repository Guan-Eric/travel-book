import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, Redirect, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { TripCard } from "@/components/TripCard";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { listTripsForUser } from "@/services/trips";
import type { Trip } from "@/types/models";

export default function HomeScreen() {
  const { user, loading, usingLocalMode, signOut } = useAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const data = await listTripsForUser(user.uid);
    setTrips(data);
  }, [user]);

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

  if (!user) {
    return <Redirect href="/welcome" />;
  }

  if (!user.onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["bottom"]}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pb-10"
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
        <View className="mb-6 mt-2">
          <Text className="font-display text-4xl text-ink">Travel Book</Text>
          <Text className="mt-2 font-sans text-base leading-6 text-muted">
            Hey {user.displayName} — plan together, vote clearly, split fairly.
          </Text>
          {usingLocalMode ? (
            <Text className="mt-3 font-sans text-sm text-terracotta">
              Local demo mode — add Firebase keys in `.env` to sync across
              devices.
            </Text>
          ) : null}
        </View>

        <View className="mb-6 flex-row gap-3">
          <View className="flex-1">
            <Link href="/trip/create" asChild>
              <Button label="New trip" />
            </Link>
          </View>
          <View className="flex-1">
            <Link href="/trip/join" asChild>
              <Button label="Join trip" variant="secondary" />
            </Link>
          </View>
        </View>

        <View className="mb-6 flex-row items-center justify-between">
          <Text className="font-sans text-sm text-muted">
            Signed in as{" "}
            <Text className="font-sans-medium text-ink">{user.displayName}</Text>
          </Text>
          <Pressable onPress={() => signOut().catch(console.error)}>
            <Text className="font-sans-medium text-sm text-accent">Sign out</Text>
          </Pressable>
        </View>

        {trips.length === 0 ? (
          <View className="rounded-panel border border-line bg-card px-5 py-8">
            <Text className="font-display text-xl text-ink">No trips yet</Text>
            <Text className="mt-2 font-sans text-base leading-6 text-muted">
              Create your first trip and invite the group. Voting, agenda, and
              expense splitting are all free for trip one.
            </Text>
          </View>
        ) : (
          trips.map((trip) => <TripCard key={trip.id} trip={trip} />)
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
