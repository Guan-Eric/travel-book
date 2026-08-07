import { useEffect, useState } from "react";
import { Alert, ScrollView, Text } from "react-native";
import { router } from "expo-router";
import { AddressField } from "@/components/AddressField";
import { AttachmentsField } from "@/components/AttachmentsField";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { extractAddressFromMapsLink } from "@/lib/links";
import { isTransportType } from "@/lib/legs";
import { useAuth } from "@/providers/AuthProvider";
import {
  uploadAttachments,
  type PendingAttachment,
} from "@/services/attachments";
import { createProposal } from "@/services/proposals";
import { getTrip } from "@/services/trips";
import type { ProposalType } from "@/types/models";

const TYPE_OPTIONS: { value: ProposalType; label: string }[] = [
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Transport" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Food / restaurant" },
];

export default function NewProposalScreen() {
  const tripId = useTripId();
  const { user, ensureSignedIn, authError } = useAuth();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProposalType>("activity");
  const [link, setLink] = useState("");
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [notes, setNotes] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [cityHint, setCityHint] = useState("");
  const [legs, setLegs] = useState<{ value: string; label: string }[]>([]);
  const [legId, setLegId] = useState("");
  const [fromLegId, setFromLegId] = useState("");
  const [toLegId, setToLegId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getTrip(tripId)
      .then((trip) => {
        setCityHint(
          trip?.legs.map((leg) => leg.city).filter(Boolean).join(", ") ?? ""
        );
        setLegs(
          trip?.legs.map((leg) => ({ value: leg.id, label: leg.city })) ?? []
        );
      })
      .catch(() => undefined);
  }, [tripId]);

  async function onCreate() {
    if (!title.trim()) {
      Alert.alert("Title required", "Give the proposal a name.");
      return;
    }
    setSaving(true);
    try {
      const authUser = await ensureSignedIn();
      const uploaded = await uploadAttachments({
        tripId,
        uid: authUser.uid,
        items: attachments,
      });
      const proposal = await createProposal({
        tripId,
        type,
        title,
        link: link || null,
        address: address || null,
        legId: isTransportType(type) ? null : legId || null,
        fromLegId: isTransportType(type) ? fromLegId || null : null,
        toLegId: isTransportType(type) ? toLegId || null : null,
        price: price ? Number(price) : null,
        notes: notes || null,
        attachments: uploaded,
        createdBy: authUser.uid,
        createdByName: authUser.displayName,
      });
      router.replace(`/trip/${tripId}/proposals/${proposal.id}`);
    } catch (e) {
      Alert.alert(
        "Could not create proposal",
        e instanceof Error ? e.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas px-5"
      contentContainerClassName="pb-12 pt-2"
      keyboardShouldPersistTaps="handled"
    >
      {authError ? (
        <Text className="mb-4 font-sans text-sm text-terracotta">
          Auth issue: {authError}. Reload the app and try again.
        </Text>
      ) : null}

      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        Pitch something for the group — then everyone can vote and comment.
        Confirming a winner moves it to Booked.
      </Text>

      <SelectField
        label="Type"
        value={type}
        options={TYPE_OPTIONS}
        onChange={(next) => {
          setType(next);
          if (isTransportType(next)) {
            setLegId("");
          } else {
            setFromLegId("");
            setToLegId("");
          }
        }}
      />
      {legs.length > 0 ? (
        isTransportType(type) ? (
          <>
            <SelectField
              label="From leg"
              value={fromLegId}
              options={[
                { value: "", label: "Select departure city" },
                ...legs,
              ]}
              onChange={setFromLegId}
            />
            <SelectField
              label="To leg"
              value={toLegId}
              options={[
                { value: "", label: "Select arrival city" },
                ...legs,
              ]}
              onChange={setToLegId}
            />
          </>
        ) : (
          <SelectField
            label="Leg (city)"
            value={legId}
            options={[
              { value: "", label: "None / whole trip" },
              ...legs,
            ]}
            onChange={setLegId}
          />
        )
      ) : null}
      <Field
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="Rooftop dinner"
      />
      <Field
        label="Link (optional)"
        value={link}
        onChangeText={(text) => {
          setLink(text);
          const extracted = extractAddressFromMapsLink(text);
          if (!address && extracted) setAddress(extracted);
        }}
        autoCapitalize="none"
        placeholder="https://"
      />
      <AddressField
        value={address}
        onChange={setAddress}
        tripId={tripId}
        link={link}
        queryHint={title}
        cityHint={cityHint}
      />
      <Field
        label="Price (optional)"
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        placeholder="120"
      />
      <Field
        label="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        placeholder="Why this works for the group"
        multiline
      />
      <AttachmentsField attachments={attachments} onChange={setAttachments} />

      <Button
        label={saving ? "Posting…" : "Post proposal"}
        onPress={onCreate}
        disabled={saving || !user}
      />
    </ScrollView>
  );
}
