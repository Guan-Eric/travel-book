import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CategoryChips } from "@/components/CategoryChips";
import { LegChips } from "@/components/LegChips";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import {
  filterAndSortProposals,
  supportScore,
  type CategoryFilter,
  type LegFilter,
  type ProposalSort,
} from "@/lib/filters";
import { routeLabel, typeLabel } from "@/lib/legs";
import { useAuth } from "@/providers/AuthProvider";
import { useAccentColor } from "@/providers/TripThemeProvider";
import { castVote, listProposals } from "@/services/proposals";
import { getTrip } from "@/services/trips";
import type { Proposal, TripLeg } from "@/types/models";

export default function ProposalsListScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const { user } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [legs, setLegs] = useState<TripLeg[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [legFilter, setLegFilter] = useState<LegFilter>("all");
  const [sort, setSort] = useState<ProposalSort>("newest");

  const visibleProposals = useMemo(
    () => filterAndSortProposals(proposals, category, sort, legFilter),
    [proposals, category, sort, legFilter]
  );

  const load = useCallback(async () => {
    const [nextProposals, trip] = await Promise.all([
      listProposals(tripId),
      getTrip(tripId),
    ]);
    setProposals(nextProposals);
    setLegs(trip?.legs ?? []);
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

  async function onToggleLike(proposalId: string) {
    if (!user) return;
    await castVote({ tripId, proposalId, uid: user.uid, value: "love" });
    await load();
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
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
          Browse ideas, heart the ones you like, and open a proposal to discuss.
          Confirm winners as bookings when the group is ready.
        </Text>

        <CategoryChips value={category} onChange={setCategory} />
        <LegChips legs={legs} value={legFilter} onChange={setLegFilter} />

        <View className="mb-4 flex-row gap-2">
          {(
            [
              ["newest", "Newest"],
              ["mostLiked", "Most liked"],
            ] as const
          ).map(([value, label]) => {
            const active = sort === value;
            return (
              <AnimatedPressable
                key={value}
                onPress={() => setSort(value)}
                scaleTo={0.94}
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
              </AnimatedPressable>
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
              Suggest a hotel, transport, activity, or restaurant for the group
              to vote on.
            </Text>
          </View>
        ) : (
          visibleProposals.map((p) => {
            const liked = p.votes.some(
              (v) => v.uid === user?.uid && v.value === "love"
            );
            const likes = supportScore(p);
            const route = routeLabel(legs, p);
            return (
              <View
                key={p.id}
                className="mb-4 rounded-panel border border-line bg-card p-4"
              >
                <Link href={`/trip/${tripId}/proposals/${p.id}`} asChild>
                  <AnimatedPressable>
                    <Text className="font-sans text-xs uppercase tracking-wide text-muted">
                      {typeLabel(p.type)} · {p.status}
                      {sort === "mostLiked" ? ` · ${likes} liked` : ""}
                    </Text>
                    <Text className="mt-1 font-display text-xl text-ink">
                      {p.title}
                    </Text>
                    {route ? (
                      <Text className="mt-1 font-sans text-sm text-accent">
                        {route}
                      </Text>
                    ) : null}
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
                  </AnimatedPressable>
                </Link>

                <AnimatedPressable
                  onPress={() => onToggleLike(p.id).catch(console.error)}
                  scaleTo={0.94}
                  className={`mt-3 flex-row items-center gap-2 self-start rounded-full px-3.5 py-2 ${
                    liked ? "bg-accent" : "bg-accent-soft"
                  }`}
                  hitSlop={8}
                >
                  <Ionicons
                    name={liked ? "heart" : "heart-outline"}
                    size={18}
                    color={liked ? "#FFFFFF" : accent}
                  />
                  <Text
                    className={`font-sans-medium text-sm ${
                      liked ? "text-white" : "text-accent"
                    }`}
                  >
                    {likes}
                  </Text>
                </AnimatedPressable>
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
