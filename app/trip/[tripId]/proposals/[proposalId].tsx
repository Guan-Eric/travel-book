import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, router } from "expo-router";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useTripId, paramToString } from "@/hooks/useTripId";
import { useAuth } from "@/providers/AuthProvider";
import { createBookingFromProposal } from "@/services/bookings";
import {
  addProposalComment,
  castVote,
  getProposal,
} from "@/services/proposals";
import type { Proposal, VoteValue } from "@/types/models";

export default function ProposalDetailScreen() {
  const tripId = useTripId();
  const params = useLocalSearchParams<{ proposalId?: string | string[] }>();
  const proposalId = paramToString(params.proposalId);
  const { user } = useAuth();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!tripId || !proposalId) return;
    setProposal(await getProposal(tripId, proposalId));
  }, [tripId, proposalId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(console.error)
        .finally(() => setLoading(false));
    }, [load])
  );

  async function onVote(value: VoteValue) {
    if (!user || !tripId || !proposalId) return;
    await castVote({ tripId, proposalId, uid: user.uid, value });
    await load();
  }

  async function onConfirm() {
    if (!proposal) return;
    try {
      await createBookingFromProposal(proposal, {
        cost: proposal.price ?? null,
      });
      router.replace(`/trip/${tripId}/bookings`);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not confirm");
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#2F5D50" />
      </View>
    );
  }

  if (!proposal) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="font-display text-xl text-ink">Proposal not found</Text>
      </View>
    );
  }

  const myVote = proposal.votes.find((v) => v.uid === user?.uid)?.value;
  const ups = proposal.votes.filter((v) => v.value === "up").length;
  const downs = proposal.votes.filter((v) => v.value === "down").length;
  const loves = proposal.votes.filter((v) => v.value === "love").length;

  return (
    <>
      <Stack.Screen options={{ title: proposal.title }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-sans text-xs uppercase tracking-wide text-muted">
          {proposal.type} · {proposal.status}
        </Text>
        <Text className="mt-2 font-display text-3xl text-ink">{proposal.title}</Text>
        <Text className="mt-2 font-sans text-base text-muted">
          Proposed by {proposal.createdByName}
        </Text>
        {proposal.price != null ? (
          <Text className="mt-3 font-sans-medium text-xl text-ink">
            ${proposal.price.toFixed(2)}
          </Text>
        ) : null}
        {proposal.notes ? (
          <Text className="mt-3 font-sans text-base leading-6 text-ink">
            {proposal.notes}
          </Text>
        ) : null}
        {proposal.link ? (
          <Pressable
            className="mt-3"
            onPress={() => Linking.openURL(proposal.link!).catch(console.error)}
          >
            <Text className="font-sans text-base text-accent underline">
              Open link
            </Text>
          </Pressable>
        ) : null}

        <Text className="mb-2 mt-8 font-sans-medium text-sm uppercase tracking-wide text-muted">
          Vote
        </Text>
        <View className="flex-row gap-2">
          {(
            [
              ["up", `👍 ${ups}`],
              ["down", `👎 ${downs}`],
              ["love", `❤️ ${loves}`],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              onPress={() => onVote(value).catch(console.error)}
              className={`rounded-full px-4 py-2 ${
                myVote === value ? "bg-accent" : "bg-accent-soft"
              }`}
            >
              <Text
                className={`font-sans-medium text-base ${
                  myVote === value ? "text-white" : "text-accent"
                }`}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {proposal.status === "open" ? (
          <View className="mt-6">
                <Button
                  label="Confirm & move to Booked"
                  variant="secondary"
                  onPress={onConfirm}
                />
          </View>
        ) : (
          <Text className="mt-6 font-sans text-base text-sage">
            This proposal is confirmed as a booking.
          </Text>
        )}

        <Text className="mb-2 mt-8 font-sans-medium text-sm uppercase tracking-wide text-muted">
          Discussion
        </Text>
        {proposal.comments.length === 0 ? (
          <Text className="mb-3 font-sans text-base text-muted">
            No comments yet — start the thread.
          </Text>
        ) : (
          proposal.comments.map((c) => (
            <View key={c.id} className="mb-3 rounded-card bg-card px-4 py-3">
              <Text className="font-sans-medium text-sm text-ink">
                {c.authorName}
              </Text>
              <Text className="mt-1 font-sans text-base leading-6 text-ink">
                {c.body}
              </Text>
            </View>
          ))
        )}

        <Field
          label="Add a comment"
          value={comment}
          onChangeText={setComment}
          placeholder="Thoughts for the group"
          multiline
        />
        <Button
          label={saving ? "Posting…" : "Post comment"}
          disabled={saving}
          onPress={async () => {
            if (!user || !tripId || !proposalId || !comment.trim()) return;
            setSaving(true);
            try {
              await addProposalComment({
                tripId,
                proposalId,
                authorId: user.uid,
                authorName: user.displayName,
                body: comment,
              });
              setComment("");
              await load();
            } catch (e) {
              Alert.alert(
                "Could not comment",
                e instanceof Error ? e.message : "Unknown error"
              );
            } finally {
              setSaving(false);
            }
          }}
        />
      </ScrollView>
    </>
  );
}
