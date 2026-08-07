import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  inferTripMode,
  type TripUiMode,
} from "@/hooks/useTripMode";
import { getTrip } from "@/services/trips";
import type { Trip } from "@/types/models";

type TripModeContextValue = {
  mode: TripUiMode;
  ready: boolean;
  setMode: (next: TripUiMode) => Promise<void>;
  toggle: () => Promise<void>;
  refreshTrip: () => Promise<void>;
};

const TripModeContext = createContext<TripModeContextValue | null>(null);

const storageKey = (tripId: string) => `tripMode:${tripId}`;

export function TripModeProvider({
  tripId,
  children,
}: {
  tripId: string;
  children: ReactNode;
}) {
  const [mode, setModeState] = useState<TripUiMode>("planning");
  const [ready, setReady] = useState(false);
  const [trip, setTrip] = useState<Trip | null>(null);

  const refreshTrip = useCallback(async () => {
    setTrip(await getTrip(tripId));
  }, [tripId]);

  useEffect(() => {
    refreshTrip().catch(console.error);
  }, [refreshTrip]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const stored = await AsyncStorage.getItem(storageKey(tripId));
      if (cancelled) return;
      if (stored === "planning" || stored === "traveling") {
        setModeState(stored);
        setReady(true);
        return;
      }
      if (!trip) return;
      setModeState(inferTripMode(trip));
      setReady(true);
    }
    load().catch(console.error);
    return () => {
      cancelled = true;
    };
  }, [tripId, trip]);

  const setMode = useCallback(
    async (next: TripUiMode) => {
      setModeState(next);
      await AsyncStorage.setItem(storageKey(tripId), next);
    },
    [tripId]
  );

  const toggle = useCallback(async () => {
    const next: TripUiMode =
      mode === "planning" ? "traveling" : "planning";
    await setMode(next);
  }, [mode, setMode]);

  const value = useMemo(
    () => ({ mode, ready, setMode, toggle, refreshTrip }),
    [mode, ready, setMode, toggle, refreshTrip]
  );

  return (
    <TripModeContext.Provider value={value}>{children}</TripModeContext.Provider>
  );
}

export function useTripModeContext(): TripModeContextValue {
  const ctx = useContext(TripModeContext);
  if (!ctx) {
    throw new Error("useTripModeContext must be used within TripModeProvider");
  }
  return ctx;
}
