import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useSegments,
} from "expo-router";
import { AddressLink } from "@/components/AddressLink";
import { AttachmentsGallery } from "@/components/AttachmentsGallery";
import { CommentList } from "@/components/CommentList";
import { Field } from "@/components/Field";
import { LinkPreviewCard } from "@/components/LinkPreviewCard";
import { Button } from "@/components/ui";
import { formatTimeDisplay } from "@/components/TimeField";
import { paramToString, useTripId } from "@/hooks/useTripId";
import { routeLabel, typeLabel } from "@/lib/legs";
import { useAuth } from "@/providers/AuthProvider";
import { attachmentsFromEntity } from "@/services/attachments";
import {
  addBookingComment,
  getBooking,
  removeBooking,
} from "@/services/bookings";
import { getTrip } from "@/services/trips";
import type { Booking, Trip } from "@/types/models";
import { useAccentColor } from "@/providers/TripThemeProvider";

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  if (value == null || value === "") return null;
  return (
    <View className="mb-4">
      <Text className="font-sans-medium text-xs uppercase tracking-wide text-muted">
        {label}
      </Text>
      <Text className="mt-1 font-sans text-base text-ink">{String(value)}</Text>
    </View>
  );
}

export default function BookingDetailsScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const segments = useSegments();
  const fromAgenda = segments.some((segment) => segment === "agenda");
  const params = useLocalSearchParams<{
    bookingId?: string | string[];
  }>();
  const bookingId = paramToString(params.bookingId);
  const { user } = useAuth();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!bookingId) return;
    const [nextBooking, nextTrip] = await Promise.all([
      getBooking(tripId, bookingId),
      getTrip(tripId),
    ]);
    setBooking(nextBooking);
    setTrip(nextTrip);
  }, [bookingId, tripId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(console.error)
        .finally(() => setLoading(false));
    }, [load])
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  if (!booking) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Text className="font-sans-bold text-xl text-ink">Booking not found</Text>
      </View>
    );
  }

  const attachments = attachmentsFromEntity(booking);
  const route = trip ? routeLabel(trip.legs, booking) : null;

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-sans text-xs uppercase tracking-wide text-muted">
          {typeLabel(booking.type)}
          {booking.proposalId ? " · picked by the group" : ""}
        </Text>
        <Text className="mb-2 mt-2 font-sans-bold text-3xl text-ink">
          {booking.title}
        </Text>
        {route ? (
          <Text className="mb-6 font-sans text-base text-accent">{route}</Text>
        ) : (
          <View className="mb-4" />
        )}

        <View className="rounded-panel border border-line bg-card p-5">
          <View className="mb-4">
            <Text className="font-sans-medium text-xs uppercase tracking-wide text-muted">
              Address / place
            </Text>
            {booking.address ? (
              <AddressLink
                address={booking.address}
                className="mt-1 font-sans text-base text-accent underline"
              />
            ) : (
              <Text className="mt-1 font-sans text-base text-muted">—</Text>
            )}
          </View>
          <DetailRow
            label={booking.type === "hotel" ? "Check in" : "Departure / date"}
            value={[
              booking.departureAt ?? booking.checkIn,
              formatTimeDisplay(booking.startTime),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <DetailRow
            label={booking.type === "hotel" ? "Check out" : "Arrival"}
            value={[
              booking.arrivalAt ?? booking.checkOut,
              formatTimeDisplay(booking.endTime),
            ]
              .filter(Boolean)
              .join(" · ")}
          />
          <DetailRow label="Transport #" value={booking.number} />
          <DetailRow
            label="Cost"
            value={booking.cost != null ? `$${booking.cost.toFixed(2)}` : null}
          />
          {booking.link ? (
            <View className="mt-2">
              <Text className="mb-2 font-sans-medium text-xs uppercase tracking-wide text-muted">
                Booking link
              </Text>
              <LinkPreviewCard tripId={tripId} link={booking.link} />
            </View>
          ) : null}
        </View>

        <AttachmentsGallery attachments={attachments} />

        <View className="mt-5 gap-2">
          <Button
            label="Edit booking & expense"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: fromAgenda
                  ? "/trip/[tripId]/agenda/edit"
                  : "/trip/[tripId]/bookings/edit",
                params: {
                  tripId,
                  bookingId: booking.id,
                  returnTo: fromAgenda ? "agenda" : "bookings",
                },
              })
            }
          />
          <Button
            label={
              booking.proposalId ? "Move back to Vote" : "Delete booking"
            }
            variant="ghost"
            onPress={() =>
              Alert.alert(
                booking.proposalId ? "Move back to Vote?" : "Delete booking?",
                booking.expenseId
                  ? "This will also remove the linked expense from Money."
                  : "This removes the booking from the trip.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: booking.proposalId ? "Move" : "Delete",
                    style: "destructive",
                    onPress: async () => {
                      try {
                        await removeBooking(tripId, booking.id);
                        router.replace(
                          booking.proposalId
                            ? `/trip/${tripId}/proposals`
                            : fromAgenda
                              ? `/trip/${tripId}/agenda`
                              : `/trip/${tripId}/bookings`
                        );
                      } catch (error) {
                        Alert.alert(
                          "Could not remove booking",
                          error instanceof Error
                            ? error.message
                            : "Unknown error"
                        );
                      }
                    },
                  },
                ]
              )
            }
          />
        </View>

        <Text className="mb-3 mt-8 font-sans-medium text-sm uppercase tracking-wide text-muted">
          Discussion
        </Text>
        <CommentList comments={booking.comments} />
        <Field
          label="Add a comment"
          value={comment}
          onChangeText={setComment}
          multiline
          variant="box"
        />
        <Button
          label={saving ? "Posting…" : "Post comment"}
          disabled={saving || !comment.trim()}
          onPress={async () => {
            if (!user || !bookingId || !comment.trim()) return;
            setSaving(true);
            try {
              await addBookingComment({
                tripId,
                bookingId,
                authorId: user.uid,
                authorName: user.displayName,
                body: comment,
              });
              setComment("");
              await load();
            } catch (error) {
              Alert.alert(
                "Could not comment",
                error instanceof Error ? error.message : "Unknown error"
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
