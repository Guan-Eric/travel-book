import "../global.css";
import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  LibreBaskerville_400Regular,
  LibreBaskerville_700Bold,
  LibreBaskerville_400Regular_Italic,
} from "@expo-google-fonts/libre-baskerville";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from "react-native-safe-area-context";
import { AuthProvider } from "@/providers/AuthProvider";
import { AppThemeProvider } from "@/providers/TripThemeProvider";
import { BRAND } from "@/theme/palette";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [loaded] = useFonts({
    LibreBaskerville_400Regular,
    LibreBaskerville_700Bold,
    LibreBaskerville_400Regular_Italic,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AppThemeProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              headerStyle: { backgroundColor: BRAND.canvas },
              headerTintColor: BRAND.ink,
              headerTitleStyle: { fontFamily: "DMSans_500Medium" },
              contentStyle: { backgroundColor: BRAND.canvas },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
            <Stack.Screen name="sign-up" options={{ title: "Sign up" }} />
            <Stack.Screen name="sign-in" options={{ title: "Sign in" }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            <Stack.Screen name="home" options={{ headerShown: false }} />
            <Stack.Screen
              name="profile"
              options={{ title: "", headerBackTitle: "Trips" }}
            />
            <Stack.Screen name="share/index" options={{ title: "" }} />
            <Stack.Screen name="trip/create" options={{ title: "" }} />
            <Stack.Screen name="trip/join" options={{ title: "" }} />
            <Stack.Screen
              name="trip/[tripId]"
              options={{
                headerShown: false,
                // Stay in the trip until Trips is tapped — no edge swipe to home.
                gestureEnabled: false,
                fullScreenGestureEnabled: false,
              }}
            />
          </Stack>
        </AuthProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
