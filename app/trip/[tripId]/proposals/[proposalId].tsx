import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, router } from "expo-router";
import { AddressField } from "@/components/AddressField";
import { AddressLink } from "@/components/AddressLink";
import { AttachmentsField } from "@/components/AttachmentsField";
import { AttachmentsGallery } from "@/components/AttachmentsGallery";
import { CommentList } from "@/components/CommentList";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { useTripId, paramToString } from "@/hooks/useTripId";
import { extractAddressFromMapsLink, openExternalUrl } from "@/lib/links";
import { useAuth } from "@/providers/AuthProvider";
import {
  attachmentsFromEntity,
  pendingFromAttachments,
  uploadAttachments,
  type PendingAttachment,
} from "@/services/attachments";
import {
  addProposalComment,
  castVote,
  getProposal,
  updateProposal,
} from "@/services/proposals";
import { getTrip } from "@/services/trips";
import type { Proposal, ProposalType, VoteValue } from "@/types/models";

const TYPE_OPTIONS: { value: ProposalType; label: string }[] = [
  { value: "hotel", label: "Hotel / lodging" },
  { value: "flight", label: "Flight / transit" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Restaurant" },
];

export default function ProposalDetailScreen() {
  const tripId = useTripId();
  const params = useLocalSearchParams<{ proposalId?: string | string[] }>();
  const proposalId = paramToString(params.proposalId);
  const { user } = useAuth();
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [cityHint, setCityHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editType, setEditType] = useState<ProposalType>("activity");
  const [editTitle, setEditTitle] = useState("");
  const [editLink, setEditLink] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editAttachments, setEditAttachments] = useState<PendingAttachment[]>(
    []
  );

  const load = useCallback(async () => {
    if (!tripId || !proposalId) return;
    const [nextProposal, trip] = await Promise.all([
      getProposal(tripId, proposalId),
      getTrip(tripId),
    ]);
    setProposal(nextProposal);
    setCityHint(
      trip?.legs.map((leg) => leg.city).filter(Boolean).join(", ") ?? ""
    );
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

  function onConfirm() {
    if (!proposal) return;
    router.push({
      pathname: "/trip/[tripId]/bookings/new",
      params: { tripId, proposalId: proposal.id },
    });
  }

  function beginEditing() {
    if (!proposal) return;
    setEditType(proposal.type);
    setEditTitle(proposal.title);
    setEditLink(proposal.link ?? "");
    setEditAddress(proposal.address ?? "");
    setEditPrice(proposal.price != null ? String(proposal.price) : "");
    setEditNotes(proposal.notes ?? "");
    setEditAttachments(
      pendingFromAttachments(attachmentsFromEntity(proposal))
    );
    setEditing(true);
  }

  async function saveEdits() {
    if (!proposalId || !editTitle.trim() || !user) return;
    setSaving(true);
    try {
      const attachments = await uploadAttachments({
        tripId,
        uid: user.uid,
        items: editAttachments,
      });
      await updateProposal(tripId, proposalId, {
        type: editType,
        title: editTitle,
        link: editLink || null,
        address: editAddress || null,
        price: editPrice ? Number(editPrice) : null,
        notes: editNotes || null,
        attachments,
      });
      setEditing(false);
      await load();
    } catch (error) {
      Alert.alert(
        "Could not update proposal",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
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
  const attachments = attachmentsFromEntity(proposal);

  return (
    <>
      <Stack.Screen options={{ title: proposal.title }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        {editing ? (
          <View className="rounded-panel border border-line bg-card p-4">
            <SelectField
              label="Type"
              value={editType}
              options={TYPE_OPTIONS}
              onChange={setEditType}
            />
            <Field
              label="Title"
              value={editTitle}
              onChangeText={setEditTitle}
            />
            <Field
              label="Link"
              value={editLink}
              onChangeText={(text) => {
                setEditLink(text);
                const extracted = extractAddressFromMapsLink(text);
                if (!editAddress && extracted) setEditAddress(extracted);
              }}
              autoCapitalize="none"
            />
            <AddressField
              value={editAddress}
              onChange={setEditAddress}
              tripId={tripId}
              link={editLink}
              queryHint={editTitle}
              cityHint={cityHint}
              disabled={saving}
            />
            <Field
              label="Estimated price"
              value={editPrice}
              onChangeText={setEditPrice}
              keyboardType="decimal-pad"
            />
            <Field
              label="Notes"
              value={editNotes}
              onChangeText={setEditNotes}
              multiline
            />
            <AttachmentsField
              attachments={editAttachments}
              onChange={setEditAttachments}
              disabled={saving}
            />
            <View className="gap-2">
              <Button
                label={saving ? "Saving…" : "Save changes"}
                onPress={saveEdits}
                disabled={saving}
              />
              <Button
                label="Cancel"
                variant="ghost"
                onPress={() => setEditing(false)}
              />
            </View>
          </View>
        ) : (
          <>
            <Text className="font-sans text-xs uppercase tracking-wide text-muted">
              {proposal.type} · {proposal.status}
            </Text>
            <Text className="mt-2 font-display text-3xl text-ink">
              {proposal.title}
            </Text>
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
            <AddressLink address={proposal.address} />
            {proposal.link ? (
              <Pressable
                className="mt-3"
                onPress={() => openExternalUrl(proposal.link!)}
              >
                <Text className="font-sans text-base text-accent underline">
                  Open link
                </Text>
              </Pressable>
            ) : null}
            <AttachmentsGallery attachments={attachments} />
            <View className="mt-4">
              <Button
                label="Edit proposal"
                variant="ghost"
                onPress={beginEditing}
              />
            </View>
          </>
        )}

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
              label="Pick & add booking details"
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
        <CommentList comments={proposal.comments} />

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
