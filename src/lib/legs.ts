import type { ProposalType, TripLeg } from "@/types/models";

/** Stored value remains "flight" for backward compatibility; UI says Transport. */
export function isTransportType(type: ProposalType): boolean {
  return type === "flight";
}

export function typeLabel(type: ProposalType): string {
  switch (type) {
    case "flight":
      return "Transport";
    case "hotel":
      return "Hotel";
    case "activity":
      return "Activity";
    case "food":
      return "Food";
    default:
      return type;
  }
}

export function legCity(
  legs: TripLeg[],
  legId?: string | null
): string | null {
  if (!legId) return null;
  return legs.find((leg) => leg.id === legId)?.city ?? null;
}

export function routeLabel(
  legs: TripLeg[],
  input: {
    legId?: string | null;
    fromLegId?: string | null;
    toLegId?: string | null;
  }
): string | null {
  const from =
    legCity(legs, input.fromLegId) ||
    (input.fromLegId ? null : legCity(legs, input.legId));
  const to = legCity(legs, input.toLegId);
  if (from && to) return `${from} → ${to}`;
  if (from) return from;
  if (to) return to;
  return null;
}

export function matchesLegFilter(
  item: {
    legId?: string | null;
    fromLegId?: string | null;
    toLegId?: string | null;
  },
  legFilter: string | "all"
): boolean {
  if (legFilter === "all") return true;
  return (
    item.legId === legFilter ||
    item.fromLegId === legFilter ||
    item.toLegId === legFilter
  );
}
