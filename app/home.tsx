import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, Redirect, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { InsetScreen } from "@/components/InsetScreen";
import { TripCard } from "@/components/TripCard";
import { Button } from "@/components/ui";
import { useAuth } from "@/providers/AuthProvider";
import { NeutralThemeProvider } from "@/providers/TripThemeProvider";
import { listTripsForUser } from "@/services/trips";
import { NEUTRAL } from "@/theme/palette";
import type { Trip } from "@/types/models";

export default function HomeScreen() {
  const { user, loading, usingLocalMode } = useAuth();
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
      <NeutralThemeProvider>
        <View className="flex-1 items-center justify-center bg-canvas">
          <ActivityIndicator color={NEUTRAL.accent} />
        </View>
      </NeutralThemeProvider>
    );
  }

  if (!user) {
    return <Redirect href="/welcome" />;
  }

  if (!user.onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <NeutralThemeProvider>
    <InsetScreen top>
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
        <View className="mb-8 mt-2 flex-row items-start justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="font-sans text-base leading-6 text-muted">
              Hey {user.displayName} — plan together, vote clearly, split fairly.
            </Text>
            {usingLocalMode ? (
              <Text className="mt-3 font-sans text-sm text-terracotta">
                Local demo mode — add Firebase keys in `.env` to sync across
                devices.
              </Text>
            ) : null}
          </View>
          <Link href="/profile" asChild>
            <AnimatedPressable
              accessibilityLabel="Edit profile"
              hitSlop={8}
              className="px-1 py-1"
            >
              <Ionicons
                name="person-circle-outline"
                size={32}
                color={NEUTRAL.ink}
              />
            </AnimatedPressable>
          </Link>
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

        {trips.length === 0 ? (
          <View className="rounded-panel border border-line bg-card px-5 py-8">
            <Text className="font-sans-bold text-xl text-ink">No trips yet</Text>
            <Text className="mt-2 font-sans text-base leading-6 text-muted">
              Create your first trip and invite the group. Voting, agenda, and
              expense splitting are all free for trip one.
            </Text>
          </View>
        ) : (
          trips.map((trip) => <TripCard key={trip.id} trip={trip} />)
        )}
      </ScrollView>
    </InsetScreen>
    </NeutralThemeProvider>
  );
}
