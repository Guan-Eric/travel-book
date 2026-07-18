import { Redirect, Tabs, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { TripsBackButton } from "@/components/TripsBackButton";
import { TripIdProvider, paramToString } from "@/hooks/useTripId";

export default function TripTabsLayout() {
  const params = useLocalSearchParams<{ tripId?: string | string[] }>();
  const tripId = paramToString(params.tripId);
  if (!tripId) return <Redirect href="/" />;

  return (
    <TripIdProvider tripId={tripId}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: "#F7F5F2" },
          headerShadowVisible: false,
          headerTintColor: "#1C1A17",
          headerTitleStyle: { fontFamily: "DMSans_500Medium" },
          headerLeft: () => <TripsBackButton />,
          tabBarActiveTintColor: "#2F5D50",
          tabBarInactiveTintColor: "#6B6560",
          tabBarStyle: {
            backgroundColor: "#FFFCFA",
            borderTopColor: "#E8E4DE",
          },
          tabBarLabelStyle: { fontFamily: "DMSans_500Medium", fontSize: 11 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Trip",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="map-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="proposals"
          options={{
            title: "Vote",
            headerShown: false,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="heart-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="bookings"
          options={{
            title: "Booked",
            headerShown: false,
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="checkmark-circle-outline"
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
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="calendar-outline" color={color} size={size} />
            ),
          }}
        />
        <Tabs.Screen
          name="expenses"
          options={{
            title: "Money",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="wallet-outline" color={color} size={size} />
            ),
          }}
        />
      </Tabs>
    </TripIdProvider>
  );
}
