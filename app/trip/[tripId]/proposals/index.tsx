import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { CategoryChips } from "@/components/CategoryChips";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import {
  filterAndSortProposals,
  supportScore,
  type CategoryFilter,
  type ProposalSort,
} from "@/lib/filters";
import { useAuth } from "@/providers/AuthProvider";
import { castVote, listProposals } from "@/services/proposals";
import type { Proposal, VoteValue } from "@/types/models";

function voteCounts(p: Proposal) {
  return {
    up: p.votes.filter((v) => v.value === "up").length,
    down: p.votes.filter((v) => v.value === "down").length,
    love: p.votes.filter((v) => v.value === "love").length,
  };
}

export default function ProposalsListScreen() {
  const tripId = useTripId();
  const { user } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [sort, setSort] = useState<ProposalSort>("newest");

  const visibleProposals = useMemo(
    () => filterAndSortProposals(proposals, category, sort),
    [proposals, category, sort]
  );

  const load = useCallback(async () => {
    setProposals(await listProposals(tripId));
    setError(null);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((e) =>
          setError(e instanceof Error ? e.message : "Failed to load proposals")
        )
        .finally(() => setLoading(false));
    }, [load])
  );

  async function onVote(proposalId: string, value: VoteValue) {
    if (!user) return;
    await castVote({ tripId, proposalId, uid: user.uid, value });
    await load();
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#2F5D50" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pb-28 pt-2"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await load();
              } finally {
                setRefreshing(false);
              }
            }}
          />
        }
      >
        <Text className="mb-4 font-sans text-base leading-6 text-muted">
          Browse ideas, vote, and open a proposal to discuss. Confirm winners as
          bookings when the group is ready.
        </Text>

        <CategoryChips value={category} onChange={setCategory} />

        <View className="mb-4 flex-row gap-2">
          {(
            [
              ["newest", "Newest"],
              ["mostSupported", "Most supported"],
            ] as const
          ).map(([value, label]) => {
            const active = sort === value;
            return (
              <Pressable
                key={value}
                onPress={() => setSort(value)}
                className={`rounded-full px-3.5 py-2 ${
                  active ? "bg-ink" : "bg-card border border-line"
                }`}
              >
                <Text
                  className={`font-sans-medium text-sm ${
                    active ? "text-white" : "text-ink"
                  }`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {error ? (
          <Text className="mb-4 font-sans text-sm text-terracotta">{error}</Text>
        ) : null}

        {visibleProposals.length === 0 ? (
          <View className="rounded-panel border border-line bg-card px-5 py-8">
            <Text className="font-display text-xl text-ink">No proposals yet</Text>
            <Text className="mt-2 font-sans text-base leading-6 text-muted">
              Suggest a hotel, flight, activity, or restaurant for the group to
              vote on.
            </Text>
          </View>
        ) : (
          visibleProposals.map((p) => {
            const counts = voteCounts(p);
            const myVote = p.votes.find((v) => v.uid === user?.uid)?.value;
            return (
              <View
                key={p.id}
                className="mb-4 rounded-panel border border-line bg-card p-4"
              >
                <Link href={`/trip/${tripId}/proposals/${p.id}`} asChild>
                  <Pressable className="active:opacity-90">
                    <Text className="font-sans text-xs uppercase tracking-wide text-muted">
                      {p.type} · {p.status}
                      {sort === "mostSupported"
                        ? ` · ${supportScore(p)} support`
                        : ""}
                    </Text>
                    <Text className="mt-1 font-display text-xl text-ink">
                      {p.title}
                    </Text>
                    {p.price != null ? (
                      <Text className="mt-1 font-sans text-base text-muted">
                        ${p.price.toFixed(2)}
                      </Text>
                    ) : null}
                    <Text className="mt-1 font-sans text-sm text-muted">
                      by {p.createdByName}
                      {p.comments.length
                        ? ` · ${p.comments.length} comment${p.comments.length === 1 ? "" : "s"}`
                        : ""}
                    </Text>
                    <Text className="mt-2 font-sans text-sm text-accent">
                      View details →
                    </Text>
                  </Pressable>
                </Link>

                <View className="mt-3 flex-row gap-2">
                  {(
                    [
                      ["up", `👍 ${counts.up}`],
                      ["down", `👎 ${counts.down}`],
                      ["love", `❤️ ${counts.love}`],
                    ] as const
                  ).map(([value, label]) => (
                    <Pressable
                      key={value}
                      onPress={() => onVote(p.id, value).catch(console.error)}
                      className={`rounded-full px-3 py-1.5 ${
                        myVote === value ? "bg-accent" : "bg-accent-soft"
                      }`}
                    >
                      <Text
                        className={`font-sans-medium text-sm ${
                          myVote === value ? "text-white" : "text-accent"
                        }`}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 border-t border-line bg-canvas px-5 pb-8 pt-3">
        <Link href={`/trip/${tripId}/proposals/new`} asChild>
          <Button label="New proposal" />
        </Link>
      </View>
    </View>
  );
}
