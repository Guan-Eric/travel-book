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
import { FilterDropdown } from "@/components/FilterDropdown";
import { InsetScreen } from "@/components/InsetScreen";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import {
  CATEGORY_OPTIONS,
  filterAndSortProposals,
  supportScore,
  type ProposalSort,
} from "@/lib/filters";
import { routeLabel, sortLegsByDate, typeLabel } from "@/lib/legs";
import { itemIconName } from "@/lib/typeIcons";
import { useAuth } from "@/providers/AuthProvider";
import { useAccentColor } from "@/providers/TripThemeProvider";
import { castVote, listProposals } from "@/services/proposals";
import { getTrip } from "@/services/trips";
import type { Proposal, ProposalType, TripLeg } from "@/types/models";

export default function ProposalsListScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const { user } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [legs, setLegs] = useState<TripLeg[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [types, setTypes] = useState<ProposalType[]>([]);
  const [legIds, setLegIds] = useState<string[]>([]);
  const [sort, setSort] = useState<ProposalSort>("newest");

  const visibleProposals = useMemo(
    () => filterAndSortProposals(proposals, types, sort, legIds),
    [proposals, types, sort, legIds]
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
      <InsetScreen top bottom={false}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={accent} />
        </View>
      </InsetScreen>
    );
  }

  return (
    <InsetScreen top bottom={false}>
      <ScrollView
        className="flex-1 px-5"
        contentContainerClassName="pb-28 pt-3"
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
        <Text className="mb-6 font-sans text-base leading-6 text-muted">
          Heart ideas you like. Open one to discuss or confirm.
        </Text>

        <View className="mb-5 flex-row flex-wrap gap-2">
          <FilterDropdown
            multiple
            title="Type"
            values={types}
            options={CATEGORY_OPTIONS}
            onChange={setTypes}
          />
          {legs.length > 0 ? (
            <FilterDropdown
              multiple
              title="City"
              values={legIds}
              options={sortLegsByDate(legs).map((leg) => ({
                value: leg.id,
                label: leg.city,
              }))}
              onChange={setLegIds}
            />
          ) : null}
          <FilterDropdown
            title="Sort"
            value={sort}
            options={[
              { value: "newest", label: "Newest" },
              { value: "mostLiked", label: "Most liked" },
            ]}
            onChange={setSort}
          />
        </View>

        {error ? (
          <Text className="mb-4 font-sans text-sm text-terracotta">{error}</Text>
        ) : null}

        {visibleProposals.length === 0 ? (
          <View className="rounded-[24px] bg-white px-5 py-10">
            <Text className="font-sans-bold text-xl text-ink">
              No proposals yet
            </Text>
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
                className="mb-3 overflow-hidden rounded-[24px] bg-white px-4 py-4"
              >
                <Link href={`/trip/${tripId}/proposals/${p.id}`} asChild>
                  <AnimatedPressable className="flex-row items-start gap-4">
                    <View className="min-w-0 flex-1 justify-center py-0.5">
                      <Text className="font-sans-medium text-xs text-muted">
                        {typeLabel(p.type)}
                        {p.status !== "open" ? ` · ${p.status}` : ""}
                      </Text>
                      <Text
                        className="mt-1.5 font-sans-bold text-[20px] leading-7 text-ink"
                        numberOfLines={2}
                      >
                        {p.title}
                      </Text>
                      {route ? (
                        <Text className="mt-1 font-sans text-sm text-accent">
                          {route}
                        </Text>
                      ) : null}
                      <View className="mt-2 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                        {p.price != null ? (
                          <Text className="font-sans-medium text-base text-ink">
                            ${p.price.toFixed(0)}
                          </Text>
                        ) : null}
                        <Text className="font-sans text-sm text-muted">
                          {p.createdByName}
                        </Text>
                      </View>
                    </View>
                    {p.link ? (
                      <LinkPreviewCard
                        tripId={tripId}
                        link={p.link}
                        compact
                        compactSize={132}
                      />
                    ) : (
                      <View className="h-[132px] w-[132px] items-center justify-center rounded-[20px] bg-accent-soft">
                        <Ionicons
                          name={itemIconName({
                            type: p.type,
                            title: p.title,
                            note: p.notes,
                            address: p.address,
                          })}
                          size={28}
                          color={accent}
                        />
                      </View>
                    )}
                  </AnimatedPressable>
                </Link>

                <View className="mt-3 flex-row items-center border-t border-line pt-3">
                  <AnimatedPressable
                    onPress={() => onToggleLike(p.id).catch(console.error)}
                    scaleTo={0.94}
                    className={`flex-row items-center gap-2 rounded-full px-3.5 py-2 ${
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
              </View>
            );
          })
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-canvas/95 px-5 pb-8 pt-3">
        <Link href={`/trip/${tripId}/proposals/new`} asChild>
          <Button label="New proposal" />
        </Link>
      </View>
    </InsetScreen>
  );
}
