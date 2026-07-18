import type { Booking, Proposal, ProposalType } from "@/types/models";

export type CategoryFilter = "all" | ProposalType;

export type ProposalSort = "newest" | "mostSupported";

export const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Flight" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Food" },
];

export function supportScore(proposal: Proposal): number {
  return proposal.votes.reduce((score, vote) => {
    if (vote.value === "love" || vote.value === "up") return score + 1;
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

export function sortProposals(
  proposals: Proposal[],
  sort: ProposalSort
): Proposal[] {
  const next = proposals.slice();
  if (sort === "mostSupported") {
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
  sort: ProposalSort
): Proposal[] {
  return sortProposals(
    filterByCategory(
      proposals.filter((p) => p.status === "open"),
      filter
    ),
    sort
  );
}

export function filterBookings(
  bookings: Booking[],
  filter: CategoryFilter
): Booking[] {
  return filterByCategory(bookings, filter);
}
