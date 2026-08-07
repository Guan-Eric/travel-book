import { useCallback, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Trip, TripLeg } from "@/types/models";

export type TripUiMode = "planning" | "traveling";

const storageKey = (tripId: string) => `tripMode:${tripId}`;

function todayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function sortLegsByDate(legs: TripLeg[]): TripLeg[] {
  return legs.slice().sort((a, b) => {
    const aStart = a.startDate ?? "";
    const bStart = b.startDate ?? "";
    if (aStart && bStart && aStart !== bStart) return aStart < bStart ? -1 : 1;
    if (aStart && !bStart) return -1;
    if (!aStart && bStart) return 1;
    const aEnd = a.endDate ?? "";
    const bEnd = b.endDate ?? "";
    if (aEnd && bEnd && aEnd !== bEnd) return aEnd < bEnd ? -1 : 1;
    if (aEnd && !bEnd) return -1;
    if (!aEnd && bEnd) return 1;
    return a.city.localeCompare(b.city);
  });
}

/** Auto mode when nothing stored yet. */
export function inferTripMode(trip: Pick<Trip, "startDate" | "legs" | "datesTbd">): TripUiMode {
  if (trip.datesTbd) return "planning";
  const sorted = sortLegsByDate(trip.legs);
  const firstArrive =
    sorted.find((leg) => leg.startDate)?.startDate ?? trip.startDate ?? null;
  if (!firstArrive) return "planning";
  return todayYmd() >= firstArrive ? "traveling" : "planning";
}

export function useTripMode(tripId: string, trip: Trip | null) {
  const [mode, setModeState] = useState<TripUiMode>("planning");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!tripId) return;
      const stored = await AsyncStorage.getItem(storageKey(tripId));
      if (cancelled) return;
      if (stored === "planning" || stored === "traveling") {
        setModeState(stored);
      } else if (trip) {
        setModeState(inferTripMode(trip));
      }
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
    const next: TripUiMode = mode === "planning" ? "traveling" : "planning";
    await setMode(next);
  }, [mode, setMode]);

  return { mode, setMode, toggle, ready };
}
