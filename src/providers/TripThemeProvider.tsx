import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { View } from "react-native";
import { useFocusEffect } from "expo-router";
import { vars } from "nativewind";
import { getTrip } from "@/services/trips";
import {
  BRAND,
  NEUTRAL,
  derivePalette,
  themeVars,
  type ThemePalette,
} from "@/theme/palette";

type TripThemeContextValue = ThemePalette & {
  refreshTheme: () => Promise<void>;
  setAccentOverride: (hex: string | null) => void;
};

const TripThemeContext = createContext<TripThemeContextValue | null>(null);

const defaultPalette = derivePalette(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const style = useMemo(() => vars(themeVars(defaultPalette)), []);
  return (
    <View style={[{ flex: 1 }, style]} className="flex-1">
      {children}
    </View>
  );
}

/** Black / grey accent for screens outside a trip. */
export function NeutralThemeProvider({ children }: { children: ReactNode }) {
  const style = useMemo(() => vars(themeVars(NEUTRAL)), []);
  return (
    <View style={[{ flex: 1 }, style]} className="flex-1">
      {children}
    </View>
  );
}

export function TripThemeProvider({
  tripId,
  children,
}: {
  tripId: string;
  children: ReactNode;
}) {
  const [accentColor, setAccentColor] = useState<string | null>(null);

  const refreshTheme = useCallback(async () => {
    const trip = await getTrip(tripId);
    setAccentColor(trip?.accentColor ?? null);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      refreshTheme().catch(console.error);
    }, [refreshTheme])
  );

  const palette = useMemo(
    () => derivePalette(accentColor),
    [accentColor]
  );

  const value = useMemo<TripThemeContextValue>(
    () => ({
      ...palette,
      refreshTheme,
      setAccentOverride: (hex) => setAccentColor(hex),
    }),
    [palette, refreshTheme]
  );

  const style = useMemo(() => vars(themeVars(palette)), [palette]);

  return (
    <TripThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, style]} className="flex-1">
        {children}
      </View>
    </TripThemeContext.Provider>
  );
}

/** Current accent hex — trip override when inside a trip, else brand plum. */
export function useAccentColor(): string {
  const tripTheme = useContext(TripThemeContext);
  return tripTheme?.accent ?? BRAND.accent;
}

export function useTripTheme(): TripThemeContextValue {
  const ctx = useContext(TripThemeContext);
  if (!ctx) {
    return {
      ...defaultPalette,
      refreshTheme: async () => undefined,
      setAccentOverride: () => undefined,
    };
  }
  return ctx;
}
