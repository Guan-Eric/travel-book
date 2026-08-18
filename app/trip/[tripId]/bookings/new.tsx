import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  BookingFields,
  type BookingDraft,
} from "@/components/BookingFields";
import { AttachmentsField } from "@/components/AttachmentsField";
import {
  buildSplitDetails,
  ExpenseSplitFields,
} from "@/components/ExpenseSplitFields";
import { Button } from "@/components/ui";
import { paramToString, useTripId } from "@/hooks/useTripId";
import { useAuth } from "@/providers/AuthProvider";
import {
  attachmentsFromEntity,
  pendingFromAttachments,
  uploadAttachments,
  type PendingAttachment,
} from "@/services/attachments";
import {
  createBookingFromProposal,
  createManualBooking,
  removeBooking,
  updateBooking,
} from "@/services/bookings";
import { createExpense, deleteExpense } from "@/services/expenses";
import { getProposal } from "@/services/proposals";
import { getTrip } from "@/services/trips";
import { useAccentColor } from "@/providers/TripThemeProvider";
import type {
  ExpenseCategory,
  Proposal,
  SplitType,
  Trip,
} from "@/types/models";

function categoryForType(type: BookingDraft["type"]): ExpenseCategory {
  if (type === "hotel") return "lodging";
  if (type === "flight") return "flights";
  if (type === "food") return "food";
  return "activities";
}

export default function NewBookingScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const params = useLocalSearchParams<{
    proposalId?: string | string[];
  }>();
  const proposalId = paramToString(params.proposalId);
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [payerId, setPayerId] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [shares, setShares] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<BookingDraft>({
    title: "",
    type: "hotel",
    address: "",
    link: "",
    legId: null,
    fromLegId: null,
    toLegId: null,
    startDate: null,
    endDate: null,
    startTime: null,
    endTime: null,
    number: "",
    cost: "",
  });
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      getTrip(tripId),
      proposalId ? getProposal(tripId, proposalId) : Promise.resolve(null),
    ])
      .then(([nextTrip, nextProposal]) => {
        if (!nextTrip) throw new Error("Trip not found");
        if (proposalId && !nextProposal) throw new Error("Proposal not found");
        setTrip(nextTrip);
        setPayerId(user?.uid ?? nextTrip.members[0]?.uid ?? "");
        if (nextProposal) {
          setProposal(nextProposal);
          setDraft((current) => ({
            ...current,
            title: nextProposal.title,
            type: nextProposal.type,
            link: nextProposal.link ?? "",
            address: nextProposal.address ?? "",
            legId: nextProposal.legId ?? null,
            fromLegId: nextProposal.fromLegId ?? null,
            toLegId: nextProposal.toLegId ?? null,
            cost:
              nextProposal.price != null ? String(nextProposal.price) : "",
          }));
          setAttachments(
            pendingFromAttachments(attachmentsFromEntity(nextProposal))
          );
        }
      })
      .catch((error) => {
        Alert.alert(
          "Could not load proposal",
          error instanceof Error ? error.message : "Unknown error"
        );
      })
      .finally(() => setLoading(false));
  }, [proposalId, tripId, user?.uid]);

  async function onAdd() {
    if (!draft.title.trim()) {
      Alert.alert("Title required");
      return;
    }
    setSaving(true);
    let createdBookingId: string | null = null;
    let createdExpenseId: string | null = null;
    try {
      const amount = Number(draft.cost);
      const shouldCreateExpense =
        trip && user && Number.isFinite(amount) && amount > 0;
      const payer = shouldCreateExpense
        ? trip.members.find((member) => member.uid === payerId)
        : null;
      if (shouldCreateExpense && !payer) {
        throw new Error("Choose who paid for this booking.");
      }
      const splitDetails = shouldCreateExpense
        ? buildSplitDetails({
            members: trip.members,
            amount,
            splitType,
            shares,
          })
        : undefined;

      if (!user) throw new Error("Sign in to save a booking.");
      const uploaded = await uploadAttachments({
        tripId,
        uid: user.uid,
        items: attachments,
      });
      let booking;
      if (proposal) {
        booking = await createBookingFromProposal(proposal, {
          title: draft.title,
          address: draft.address || null,
          link: draft.link || null,
          legId: draft.legId,
          fromLegId: draft.fromLegId,
          toLegId: draft.toLegId,
          checkIn: draft.type === "hotel" ? draft.startDate : null,
          checkOut: draft.type === "hotel" ? draft.endDate : null,
          departureAt:
            draft.type === "hotel" ? null : draft.startDate,
          arrivalAt: draft.type === "flight" ? draft.endDate : null,
          startTime: draft.startTime,
          endTime: draft.endTime,
          number: draft.number || null,
          cost: draft.cost ? Number(draft.cost) : null,
          attachments: uploaded,
        });
      } else {
        booking = await createManualBooking({
          tripId,
          type: draft.type,
          title: draft.title,
          address: draft.address || null,
          checkIn: draft.type === "hotel" ? draft.startDate : null,
          checkOut: draft.type === "hotel" ? draft.endDate : null,
          departureAt:
            draft.type === "hotel" ? null : draft.startDate,
          arrivalAt: draft.type === "flight" ? draft.endDate : null,
          startTime: draft.startTime,
          endTime: draft.endTime,
          number: draft.number || null,
          cost: draft.cost ? Number(draft.cost) : null,
          link: draft.link || null,
          legId: draft.legId,
          fromLegId: draft.fromLegId,
          toLegId: draft.toLegId,
          attachments: uploaded,
        });
      }
      createdBookingId = booking.id;

      if (shouldCreateExpense && payer) {
        const expense = await createExpense({
          tripId,
          title: draft.title,
          amount,
          category: categoryForType(draft.type),
          payerId: payer.uid,
          payerName: payer.displayName,
          memberIds: trip.members.map((member) => member.uid),
          splitType,
          splitDetails,
          createdBy: user.uid,
          sourceBookingId: booking.id,
        });
        createdExpenseId = expense.id;
        await updateBooking(tripId, booking.id, { expenseId: expense.id });
      }
      router.replace(`/trip/${tripId}/bookings`);
    } catch (e) {
      if (createdExpenseId) {
        await deleteExpense(tripId, createdExpenseId).catch(() => undefined);
      }
      if (createdBookingId) {
        await removeBooking(tripId, createdBookingId).catch(() => undefined);
      }
      Alert.alert(
        "Could not add booking",
        e instanceof Error ? e.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-canvas px-5"
      contentContainerClassName="pb-12 pt-2"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        {proposal
          ? "The group picked this proposal. Add the booking details before moving it to Booked."
          : "Add a confirmed stay or transit manually when you already booked outside the app."}
      </Text>

      <BookingFields
        value={draft}
        onChange={setDraft}
        lockedType={Boolean(proposal)}
        tripId={tripId}
        legOptions={
          trip?.legs.map((leg) => ({ value: leg.id, label: leg.city })) ?? []
        }
        tripStartDate={trip?.startDate}
        tripEndDate={trip?.endDate}
        legs={trip?.legs ?? []}
      />
      <AttachmentsField attachments={attachments} onChange={setAttachments} />
      {trip && Number(draft.cost) > 0 ? (
        <View className="mb-4 rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-sans-bold text-xl text-ink">
            Add to trip expenses
          </Text>
          <Text className="mb-4 font-sans text-sm leading-5 text-muted">
            This booking cost will appear in Money and update group balances.
          </Text>
          <ExpenseSplitFields
            members={trip.members}
            payerId={payerId}
            onPayerChange={setPayerId}
            splitType={splitType}
            onSplitTypeChange={setSplitType}
            shares={shares}
            onSharesChange={setShares}
          />
        </View>
      ) : null}
      <Button
        label={
          saving
            ? "Saving…"
            : proposal
              ? "Save details & move to Booked"
              : "Save booking"
        }
        onPress={onAdd}
        disabled={saving}
      />
    </ScrollView>
  );
}
