import type { Booking, Proposal, ProposalType } from "@/types/models";
import { matchesLegFilter } from "@/lib/legs";

export type ProposalSort = "newest" | "mostLiked";

export const CATEGORY_OPTIONS: { value: ProposalType; label: string }[] = [
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Transport" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Food" },
];

export function supportScore(proposal: Proposal): number {
  return proposal.votes.reduce((score, vote) => {
    if (vote.value === "love") return score + 1;
    return score;
  }, 0);
}

export function filterByCategory<T extends { type: ProposalType }>(
  items: T[],
  types: ProposalType[]
): T[] {
  if (types.length === 0) return items;
  return items.filter((item) => types.includes(item.type));
}

export function filterByLeg<
  T extends {
    legId?: string | null;
    fromLegId?: string | null;
    toLegId?: string | null;
  },
>(items: T[], legIds: string[]): T[] {
  if (legIds.length === 0) return items;
  return items.filter((item) =>
    legIds.some((id) => matchesLegFilter(item, id))
  );
}

export function sortProposals(
  proposals: Proposal[],
  sort: ProposalSort
): Proposal[] {
  const next = proposals.slice();
  if (sort === "mostLiked") {
    next.sort(
      (a, b) =>
        supportScore(b) - supportScore(a) || b.createdAt - a.createdAt
    );
  } else {
    next.sort((a, b) => b.createdAt - a.createdAt);
  }
  return next;
}

export function filterAndSortProposals(
  proposals: Proposal[],
  types: ProposalType[],
  sort: ProposalSort,
  legIds: string[] = []
): Proposal[] {
  return sortProposals(
    filterByLeg(
      filterByCategory(
        proposals.filter((p) => p.status === "open"),
        types
      ),
      legIds
    ),
    sort
  );
}

export function filterBookings(
  bookings: Booking[],
  types: ProposalType[],
  legIds: string[] = []
): Booking[] {
  return filterByLeg(filterByCategory(bookings, types), legIds);
}
