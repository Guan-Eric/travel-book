import { useGlobalSearchParams } from "expo-router";
import { createContext, useContext } from "react";

const TripIdContext = createContext<string | null>(null);

export function TripIdProvider({
  tripId,
  children,
}: {
  tripId: string;
  children: React.ReactNode;
}) {
  return (
    <TripIdContext.Provider value={tripId}>{children}</TripIdContext.Provider>
  );
}

/** Normalize expo-router search params that may be string | string[]. */
export function paramToString(
  value: string | string[] | undefined
): string | null {
  if (typeof value === "string" && value.length > 0) return value;
  if (Array.isArray(value) && typeof value[0] === "string" && value[0]) {
    return value[0];
  }
  return null;
}

export function useTripId(): string {
  const fromContext = useContext(TripIdContext);
  const global = useGlobalSearchParams<{ tripId?: string | string[] }>();
  const fromParams = paramToString(global.tripId);
  const tripId = fromContext ?? fromParams;
  if (!tripId) {
    throw new Error("Missing trip id — go back to the trip and try again.");
  }
  return tripId;
}

export function useOptionalTripId(): string | null {
  const fromContext = useContext(TripIdContext);
  const global = useGlobalSearchParams<{ tripId?: string | string[] }>();
  return fromContext ?? paramToString(global.tripId);
}
