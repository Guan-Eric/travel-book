import type { Booking, Proposal, ProposalType } from "@/types/models";
import { matchesLegFilter } from "@/lib/legs";

export type CategoryFilter = "all" | ProposalType;

export type ProposalSort = "newest" | "mostLiked";

export type LegFilter = "all" | string;

export const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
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
  filter: CategoryFilter
): T[] {
  if (filter === "all") return items;
  return items.filter((item) => item.type === filter);
}

export function filterByLeg<
  T extends {
    legId?: string | null;
    fromLegId?: string | null;
    toLegId?: string | null;
  },
>(items: T[], legFilter: LegFilter): T[] {
  if (legFilter === "all") return items;
  return items.filter((item) => matchesLegFilter(item, legFilter));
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
  filter: CategoryFilter,
  sort: ProposalSort,
  legFilter: LegFilter = "all"
): Proposal[] {
  return sortProposals(
    filterByLeg(
      filterByCategory(
        proposals.filter((p) => p.status === "open"),
        filter
      ),
      legFilter
    ),
    sort
  );
}

export function filterBookings(
  bookings: Booking[],
  filter: CategoryFilter,
  legFilter: LegFilter = "all"
): Booking[] {
  return filterByLeg(filterByCategory(bookings, filter), legFilter);
}
