import type { AgendaBlock, Booking, ProposalType } from "@/types/models";

export type TypeIconName =
  | "bed-outline"
  | "airplane-outline"
  | "train-outline"
  | "bus-outline"
  | "car-outline"
  | "boat-outline"
  | "bicycle-outline"
  | "compass-outline"
  | "restaurant-outline"
  | "calendar-outline"
  | "color-palette-outline"
  | "walk-outline"
  | "water-outline"
  | "ticket-outline"
  | "flower-outline"
  | "leaf-outline"
  | "fitness-outline"
  | "camera-outline"
  | "bag-outline"
  | "wine-outline";

type KeywordIcon = { keyword: string; icon: TypeIconName };

const TRANSPORT_KEYWORDS: KeywordIcon[] = [
  { keyword: "eurostar", icon: "train-outline" },
  { keyword: "airport", icon: "airplane-outline" },
  { keyword: "airline", icon: "airplane-outline" },
  { keyword: "subway", icon: "train-outline" },
  { keyword: "flight", icon: "airplane-outline" },
  { keyword: "plane", icon: "airplane-outline" },
  { keyword: "train", icon: "train-outline" },
  { keyword: "metro", icon: "train-outline" },
  { keyword: "coach", icon: "bus-outline" },
  { keyword: "rental", icon: "car-outline" },
  { keyword: "cruise", icon: "boat-outline" },
  { keyword: "ferry", icon: "boat-outline" },
  { keyword: "cycle", icon: "bicycle-outline" },
  { keyword: "drive", icon: "car-outline" },
  { keyword: "taxi", icon: "car-outline" },
  { keyword: "uber", icon: "car-outline" },
  { keyword: "lyft", icon: "car-outline" },
  { keyword: "boat", icon: "boat-outline" },
  { keyword: "ship", icon: "boat-outline" },
  { keyword: "rail", icon: "train-outline" },
  { keyword: "bike", icon: "bicycle-outline" },
  { keyword: "tgv", icon: "train-outline" },
  { keyword: "bus", icon: "bus-outline" },
  { keyword: "car", icon: "car-outline" },
].sort((a, b) => b.keyword.length - a.keyword.length);

const ACTIVITY_KEYWORDS: KeywordIcon[] = [
  { keyword: "nightlife", icon: "wine-outline" },
  { keyword: "viewpoint", icon: "camera-outline" },
  { keyword: "football", icon: "fitness-outline" },
  { keyword: "fitness", icon: "fitness-outline" },
  { keyword: "massage", icon: "flower-outline" },
  { keyword: "gallery", icon: "color-palette-outline" },
  { keyword: "concert", icon: "ticket-outline" },
  { keyword: "theatre", icon: "ticket-outline" },
  { keyword: "theater", icon: "ticket-outline" },
  { keyword: "lookout", icon: "camera-outline" },
  { keyword: "museum", icon: "color-palette-outline" },
  { keyword: "ticket", icon: "ticket-outline" },
  { keyword: "garden", icon: "leaf-outline" },
  { keyword: "market", icon: "bag-outline" },
  { keyword: "soccer", icon: "fitness-outline" },
  { keyword: "tennis", icon: "fitness-outline" },
  { keyword: "photo", icon: "camera-outline" },
  { keyword: "beach", icon: "water-outline" },
  { keyword: "sport", icon: "fitness-outline" },
  { keyword: "trail", icon: "walk-outline" },
  { keyword: "hike", icon: "walk-outline" },
  { keyword: "trek", icon: "walk-outline" },
  { keyword: "walk", icon: "walk-outline" },
  { keyword: "swim", icon: "water-outline" },
  { keyword: "pool", icon: "water-outline" },
  { keyword: "show", icon: "ticket-outline" },
  { keyword: "spa", icon: "flower-outline" },
  { keyword: "park", icon: "leaf-outline" },
  { keyword: "golf", icon: "fitness-outline" },
  { keyword: "gym", icon: "fitness-outline" },
  { keyword: "shop", icon: "bag-outline" },
  { keyword: "club", icon: "wine-outline" },
  { keyword: "bar", icon: "wine-outline" },
].sort((a, b) => b.keyword.length - a.keyword.length);

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function haystackOf(parts: Array<string | null | undefined>): string {
  return parts
    .filter((part): part is string => Boolean(part && part.trim()))
    .join(" ")
    .toLowerCase();
}

function matchKeywordIcon(
  haystack: string,
  keywords: KeywordIcon[]
): TypeIconName | null {
  if (!haystack) return null;
  for (const { keyword, icon } of keywords) {
    const pattern = new RegExp(
      `(^|[^a-z0-9])${escapeRegExp(keyword)}([^a-z0-9]|$)`,
      "i"
    );
    if (pattern.test(haystack)) return icon;
  }
  return null;
}

export function typeIconName(type: ProposalType): TypeIconName {
  switch (type) {
    case "hotel":
      return "bed-outline";
    case "flight":
      return "airplane-outline";
    case "activity":
      return "compass-outline";
    case "food":
      return "restaurant-outline";
  }
}

export function itemIconName(input: {
  type?: ProposalType | null;
  title?: string | null;
  note?: string | null;
  address?: string | null;
  number?: string | null;
}): TypeIconName {
  const type = input.type ?? null;
  if (!type) return "calendar-outline";
  if (type === "hotel") return "bed-outline";
  if (type === "food") return "restaurant-outline";

  const haystack = haystackOf([
    input.title,
    input.note,
    input.address,
    input.number,
  ]);

  if (type === "flight") {
    return matchKeywordIcon(haystack, TRANSPORT_KEYWORDS) ?? "airplane-outline";
  }
  return matchKeywordIcon(haystack, ACTIVITY_KEYWORDS) ?? "compass-outline";
}

export function inferAgendaBlockType(
  block: AgendaBlock,
  bookings: Booking[]
): ProposalType | null {
  if (block.type) return block.type;
  if (block.sourceBookingId) {
    const booking = bookings.find((b) => b.id === block.sourceBookingId);
    if (booking) return booking.type;
  }
  const title = block.title;
  if (title.startsWith("Depart:") || title.startsWith("Arrive:")) {
    return "flight";
  }
  if (title.startsWith("Check in:") || title.startsWith("Check out:")) {
    return "hotel";
  }
  if (title.startsWith("Reservation:")) return "food";
  if (title.startsWith("Booked:")) return "activity";
  return null;
}

export function agendaBlockIconName(
  block: AgendaBlock,
  bookings: Booking[]
): TypeIconName {
  const booking = block.sourceBookingId
    ? bookings.find((b) => b.id === block.sourceBookingId)
    : undefined;
  return itemIconName({
    type: inferAgendaBlockType(block, bookings),
    title: block.title,
    note: block.note,
    address: block.address ?? booking?.address,
    number: booking?.number,
  });
}
