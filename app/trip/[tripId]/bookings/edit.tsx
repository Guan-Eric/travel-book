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
import { buildEqualSplit } from "@/lib/balances";
import { useAuth } from "@/providers/AuthProvider";
import {
  attachmentsFromEntity,
  pendingFromAttachments,
  uploadAttachments,
  type PendingAttachment,
} from "@/services/attachments";
import { getBooking, updateBooking } from "@/services/bookings";
import {
  createExpense,
  deleteExpense,
  getExpense,
  updateExpense,
} from "@/services/expenses";
import { getTrip } from "@/services/trips";
import { useAccentColor } from "@/providers/TripThemeProvider";
import type {
  Booking,
  Expense,
  ExpenseCategory,
  SplitType,
  Trip,
} from "@/types/models";

function categoryForType(type: BookingDraft["type"]): ExpenseCategory {
  if (type === "hotel") return "lodging";
  if (type === "flight") return "flights";
  if (type === "food") return "food";
  return "activities";
}

export default function EditBookingScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const params = useLocalSearchParams<{
    bookingId?: string | string[];
    returnTo?: string | string[];
  }>();
  const bookingId = paramToString(params.bookingId);
  const { user } = useAuth();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  useEffect(() => {
    if (!bookingId) return;
    Promise.all([getTrip(tripId), getBooking(tripId, bookingId)])
      .then(async ([nextTrip, nextBooking]) => {
        if (!nextTrip || !nextBooking) throw new Error("Booking not found");
        const nextExpense = nextBooking.expenseId
          ? await getExpense(tripId, nextBooking.expenseId)
          : null;
        setTrip(nextTrip);
        setBooking(nextBooking);
        setExpense(nextExpense);
        setDraft({
          title: nextBooking.title,
          type: nextBooking.type,
          address: nextBooking.address ?? "",
          link: nextBooking.link ?? "",
          legId: nextBooking.legId ?? null,
          fromLegId: nextBooking.fromLegId ?? null,
          toLegId: nextBooking.toLegId ?? null,
          startDate: nextBooking.departureAt ?? nextBooking.checkIn ?? null,
          endDate: nextBooking.arrivalAt ?? nextBooking.checkOut ?? null,
          startTime: nextBooking.startTime ?? null,
          endTime: nextBooking.endTime ?? null,
          number: nextBooking.number ?? "",
          cost:
            nextBooking.cost != null ? String(nextBooking.cost) : "",
        });
        setAttachments(
          pendingFromAttachments(attachmentsFromEntity(nextBooking))
        );
        setPayerId(
          nextExpense?.payerId ?? user?.uid ?? nextTrip.members[0]?.uid ?? ""
        );
        setSplitType(nextExpense?.splitType ?? "equal");
        if (nextExpense) {
          setShares(
            Object.fromEntries(
              nextExpense.splitDetails.map((detail) => [
                detail.uid,
                String(
                  nextExpense.splitType === "percent"
                    ? (detail.percent ?? 0)
                    : detail.amount
                ),
              ])
            )
          );
        }
      })
      .catch((error) =>
        Alert.alert(
          "Could not load booking",
          error instanceof Error ? error.message : "Unknown error"
        )
      )
      .finally(() => setLoading(false));
  }, [bookingId, tripId, user?.uid]);

  async function save() {
    if (!booking || !bookingId || !trip || !user || !draft.title.trim()) return;
    setSaving(true);
    try {
      const amount = Number(draft.cost || 0);
      const uploaded = await uploadAttachments({
        tripId,
        uid: user.uid,
        items: attachments,
      });
      await updateBooking(tripId, bookingId, {
        title: draft.title,
        type: draft.type,
        address: draft.address || null,
        link: draft.link || null,
        legId: draft.legId,
        fromLegId: draft.fromLegId,
        toLegId: draft.toLegId,
        checkIn: draft.type === "hotel" ? draft.startDate : null,
        checkOut: draft.type === "hotel" ? draft.endDate : null,
        departureAt: draft.type === "hotel" ? null : draft.startDate,
        arrivalAt: draft.type === "flight" ? draft.endDate : null,
        startTime: draft.startTime,
        endTime: draft.endTime,
        number: draft.number || null,
        cost: amount > 0 ? amount : null,
        attachments: uploaded,
      });

      if (amount > 0) {
        const payer = trip.members.find((member) => member.uid === payerId);
        if (!payer) throw new Error("Choose who paid for this booking.");
        const splitDetails =
          splitType === "equal"
            ? buildEqualSplit(
                trip.members.map((member) => member.uid),
                amount
              )
            : buildSplitDetails({
                members: trip.members,
                amount,
                splitType,
                shares,
              });
        if (expense) {
          await updateExpense(tripId, expense.id, {
            title: draft.title,
            amount,
            category: categoryForType(draft.type),
            payerId: payer.uid,
            payerName: payer.displayName,
            splitType,
            splitDetails,
          });
        } else {
          const created = await createExpense({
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
            sourceBookingId: bookingId,
          });
          await updateBooking(tripId, bookingId, { expenseId: created.id });
        }
      } else if (expense) {
        await deleteExpense(tripId, expense.id);
        await updateBooking(tripId, bookingId, { expenseId: null });
      }

      router.back();
    } catch (error) {
      Alert.alert(
        "Could not update booking",
        error instanceof Error ? error.message : "Unknown error"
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
      <BookingFields
        value={draft}
        onChange={setDraft}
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
            Trip expense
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
        label={saving ? "Saving…" : "Save changes"}
        onPress={save}
        disabled={saving}
      />
    </ScrollView>
  );
}
