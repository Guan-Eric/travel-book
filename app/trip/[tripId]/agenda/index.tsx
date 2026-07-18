import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Field } from "@/components/Field";
import { TimeField, formatTimeDisplay } from "@/components/TimeField";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import {
  addAgendaBlock,
  createAgendaDay,
  sortBlocksByTime,
  syncAgendaFromTrip,
} from "@/services/agenda";
import { listBookings } from "@/services/bookings";
import { getTrip } from "@/services/trips";
import type { AgendaDay, Trip } from "@/types/models";

export default function AgendaScreen() {
  const tripId = useTripId();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [days, setDays] = useState<AgendaDay[]>([]);
  const [dayLabel, setDayLabel] = useState("");
  const [blockTitle, setBlockTitle] = useState("");
  const [blockTime, setBlockTime] = useState<string | null>(null);
  const [editingDayId, setEditingDayId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [nextTrip, bookings] = await Promise.all([
      getTrip(tripId),
      listBookings(tripId),
    ]);
    if (!nextTrip) return;
    const data = await syncAgendaFromTrip(nextTrip, bookings);
    setTrip(nextTrip);
    setDays(data);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  return (
    <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        Trip days are created from your dates. Confirmed bookings appear
        automatically; add loose plans around them. Timed plans sort
        ascending; items without a time stay at the end.
      </Text>

      {trip?.datesTbd ? (
        <View className="mb-6 rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-sans text-sm leading-5 text-muted">
            This trip has TBD dates, so add agenda days manually.
          </Text>
          <Field
            label="New day label"
            value={dayLabel}
            onChangeText={setDayLabel}
            placeholder="Day 1 · Arrive Lisbon"
          />
          <Button
            label="Add day"
            onPress={async () => {
              if (!dayLabel.trim()) return;
              const day = await createAgendaDay({ tripId, dayLabel });
              setDayLabel("");
              setEditingDayId(day.id);
              await load();
            }}
          />
        </View>
      ) : null}

      {days.length > 0 ? (
        days.map((agendaDay) => (
          <View
            key={agendaDay.id}
            className="mb-5 rounded-panel border border-line bg-card p-4"
          >
            <Text className="font-display text-xl text-ink">
              {agendaDay.dayLabel}
            </Text>
            {agendaDay.date ? (
              <Text className="mb-4 mt-1 font-sans text-sm text-muted">
                {new Date(`${agendaDay.date}T12:00:00`).toLocaleDateString(
                  undefined,
                  { weekday: "long", month: "long", day: "numeric" }
                )}
              </Text>
            ) : (
              <View className="mb-3" />
            )}

            {agendaDay.blocks.length === 0 ? (
              <Text className="mb-4 font-sans text-sm text-muted">
                Nothing planned yet.
              </Text>
            ) : null}

            {sortBlocksByTime(agendaDay.blocks).map((block) => (
              <Pressable
                key={block.id}
                onPress={() => {
                  if (block.sourceBookingId) {
                    router.push({
                      pathname: "/trip/[tripId]/agenda/[bookingId]",
                      params: { tripId, bookingId: block.sourceBookingId },
                    });
                    return;
                  }
                  router.push({
                    pathname: "/trip/[tripId]/agenda/activity/[blockId]",
                    params: { tripId, blockId: block.id },
                  });
                }}
                className="mb-3 flex-row items-start border-b border-line pb-3"
              >
                <View className="w-20 pt-0.5">
                  <Text
                    className={`font-sans-medium text-sm ${
                      block.time ? "text-accent" : "text-muted"
                    }`}
                  >
                    {formatTimeDisplay(block.time) ?? "—"}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="font-sans-medium text-base text-ink">
                    {block.title}
                  </Text>
                  <Text className="mt-1 font-sans text-xs uppercase tracking-wide text-accent">
                    {block.generated
                      ? "Booking · view details"
                      : "Plan · view / edit"}
                  </Text>
                  {block.address ? (
                    <Text className="mt-1 font-sans text-sm text-muted">
                      {block.address}
                    </Text>
                  ) : null}
                  {block.note ? (
                    <Text className="mt-1 font-sans text-sm text-muted">
                      {block.note}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}

            {editingDayId === agendaDay.id ? (
              <View className="mt-2 border-t border-line pt-4">
                <Field
                  label="Plan"
                  value={blockTitle}
                  onChangeText={setBlockTitle}
                  placeholder="Morning museum"
                />
                <TimeField label="Time" value={blockTime} onChange={setBlockTime} />
                <View className="gap-2">
                  <Button
                    label="Add to this day"
                    variant="secondary"
                    onPress={async () => {
                      if (!blockTitle.trim()) return;
                      const created = await addAgendaBlock({
                        tripId,
                        dayId: agendaDay.id,
                        title: blockTitle,
                        time: blockTime,
                      });
                      const block = created.blocks[created.blocks.length - 1];
                      setBlockTitle("");
                      setBlockTime(null);
                      setEditingDayId(null);
                      await load();
                      if (block) {
                        router.push({
                          pathname: "/trip/[tripId]/agenda/activity/[blockId]",
                          params: { tripId, blockId: block.id },
                        });
                      }
                    }}
                  />
                  <Button
                    label="Cancel"
                    variant="ghost"
                    onPress={() => setEditingDayId(null)}
                  />
                </View>
              </View>
            ) : (
              <Button
                label="Add a plan"
                variant="ghost"
                onPress={() => {
                  setBlockTitle("");
                  setBlockTime(null);
                  setEditingDayId(agendaDay.id);
                }}
              />
            )}
          </View>
        ))
      ) : (
        <Text className="font-sans text-base text-muted">
          {trip?.datesTbd
            ? "Add a day to start the agenda."
            : "Add trip dates to generate the agenda."}
        </Text>
      )}
    </ScrollView>
  );
}
