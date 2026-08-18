import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Field } from "@/components/Field";
import { InsetScreen } from "@/components/InsetScreen";
import { SelectField } from "@/components/SelectField";
import { TimeField, formatTimeDisplay } from "@/components/TimeField";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { routeLabel } from "@/lib/legs";
import { agendaBlockIconName } from "@/lib/typeIcons";
import { useAccentColor } from "@/providers/TripThemeProvider";
import {
  addAgendaBlock,
  createAgendaDay,
  sortBlocksByTime,
  syncAgendaFromTrip,
} from "@/services/agenda";
import { listBookings } from "@/services/bookings";
import { getTrip } from "@/services/trips";
import type { AgendaDay, Booking, ProposalType, Trip } from "@/types/models";

const AGENDA_TYPE_OPTIONS: { value: ProposalType | ""; label: string }[] = [
  { value: "", label: "None (optional)" },
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Transport" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Food" },
];

export default function AgendaScreen() {
  const tripId = useTripId();
  const accent = useAccentColor();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [days, setDays] = useState<AgendaDay[]>([]);
  const [dayLabel, setDayLabel] = useState("");
  const [blockTitle, setBlockTitle] = useState("");
  const [blockType, setBlockType] = useState<ProposalType | "">("");
  const [blockTime, setBlockTime] = useState<string | null>(null);
  const [addingDayId, setAddingDayId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [nextTrip, bookings] = await Promise.all([
      getTrip(tripId),
      listBookings(tripId),
    ]);
    if (!nextTrip) return;
    const data = await syncAgendaFromTrip(nextTrip, bookings);
    setTrip(nextTrip);
    setBookings(bookings);
    setDays(data);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  return (
    <InsetScreen top bottom={false}>
    <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        Trip days are created from your dates. Confirmed bookings appear
        automatically; tap a plan to edit it. Timed plans sort ascending;
        items without a time stay at the end.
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
              setAddingDayId(day.id);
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
            <Text className="font-sans-bold text-xl text-ink">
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

            {sortBlocksByTime(agendaDay.blocks).map((block) => {
              const route = trip ? routeLabel(trip.legs, block) : null;
              const transportLink =
                Boolean(block.fromLegId || block.toLegId) &&
                (block.title.startsWith("Depart:") ||
                  block.title.startsWith("Arrive:"));
              const iconName = agendaBlockIconName(block, bookings);
              return (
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
                  className={`mb-3 flex-row items-start border-b pb-3 ${
                    transportLink
                      ? "border-accent/30 bg-accent-soft/40 -mx-2 rounded-lg px-2 pt-2"
                      : "border-line"
                  }`}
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
                    <View className="flex-row items-start gap-2">
                      <Ionicons
                        name={iconName}
                        size={18}
                        color={accent}
                        style={{ marginTop: 2 }}
                      />
                      <Text className="min-w-0 flex-1 font-sans-medium text-base text-ink">
                        {block.title}
                      </Text>
                    </View>
                    {route ? (
                      <Text className="mt-1 font-sans text-xs uppercase tracking-wide text-accent">
                        {transportLink ? `Transport · ${route}` : route}
                      </Text>
                    ) : null}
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
              );
            })}

            {addingDayId === agendaDay.id ? (
              <View className="mt-2 border-t border-line pt-4">
                <Field
                  label="Plan"
                  value={blockTitle}
                  onChangeText={setBlockTitle}
                  placeholder="Morning museum"
                />
                <SelectField
                  label="Type"
                  value={blockType}
                  options={AGENDA_TYPE_OPTIONS}
                  onChange={setBlockType}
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
                        type: blockType || null,
                        time: blockTime,
                      });
                      const block = created.blocks[created.blocks.length - 1];
                      setBlockTitle("");
                      setBlockType("");
                      setBlockTime(null);
                      setAddingDayId(null);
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
                    onPress={() => {
                      setBlockTitle("");
                      setBlockType("");
                      setBlockTime(null);
                      setAddingDayId(null);
                    }}
                  />
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => {
                  setBlockTitle("");
                  setBlockType("");
                  setBlockTime(null);
                  setAddingDayId(agendaDay.id);
                }}
                accessibilityRole="button"
                accessibilityLabel="Add a plan"
                hitSlop={8}
                className="mt-1 self-start py-2 pr-2"
              >
                <Ionicons name="add-circle-outline" size={28} color={accent} />
              </Pressable>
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
    </InsetScreen>
  );
}
