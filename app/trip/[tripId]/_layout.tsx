import { useEffect } from "react";
import { Pressable } from "react-native";
import { Redirect, Tabs, useLocalSearchParams, useRouter, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { TripsBackButton } from "@/components/TripsBackButton";
import { TripIdProvider, paramToString, useTripId } from "@/hooks/useTripId";
import {
  TripModeProvider,
  useTripModeContext,
} from "@/providers/TripModeProvider";
import {
  TripThemeProvider,
  useAccentColor,
} from "@/providers/TripThemeProvider";
import { BRAND } from "@/theme/palette";

function TripTabs() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const router = useRouter();
  const segments = useSegments();
  const { mode, ready } = useTripModeContext();
  const planning = mode === "planning";

  useEffect(() => {
    if (!ready) return;
    const path = segments.join("/");
    if (planning && path.includes("expenses")) {
      router.replace(`/trip/${tripId}`);
    } else if (!planning && path.includes("proposals")) {
      router.replace(`/trip/${tripId}`);
    }
  }, [mode, planning, ready, router, segments, tripId]);

  if (!ready) return null;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: BRAND.canvas },
        headerShadowVisible: false,
        headerTintColor: BRAND.ink,
        headerTitleStyle: { fontFamily: "DMSans_500Medium" },
        headerLeft: () => null,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: BRAND.muted,
        tabBarStyle: {
          backgroundColor: BRAND.card,
          borderTopColor: BRAND.line,
        },
        tabBarLabelStyle: { fontFamily: "DMSans_500Medium", fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Trip",
          headerLeft: () => <TripsBackButton />,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "map" : "map-outline"}
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          href: null,
          headerLeft: () => (
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Back"
              className="px-2"
            >
              <Ionicons name="chevron-back" size={28} color={BRAND.ink} />
            </Pressable>
          ),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="proposals"
        options={{
          title: "Vote",
          headerShown: false,
          href: planning ? undefined : null,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "heart" : "heart-outline"}
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="expenses"
        options={{
          title: "Money",
          href: planning ? null : undefined,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "wallet" : "wallet-outline"}
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Booked",
          headerShown: false,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "checkmark-circle" : "checkmark-circle-outline"}
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="agenda"
        options={{
          title: "Agenda",
          headerShown: false,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? "calendar" : "calendar-outline"}
              color={color}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}

export default function TripTabsLayout() {
  const params = useLocalSearchParams<{ tripId?: string | string[] }>();
  const tripId = paramToString(params.tripId);
  if (!tripId) return <Redirect href="/" />;

  return (
    <TripIdProvider tripId={tripId}>
      <TripThemeProvider tripId={tripId}>
        <TripModeProvider tripId={tripId}>
          <TripTabs />
        </TripModeProvider>
      </TripThemeProvider>
    </TripIdProvider>
  );
}
