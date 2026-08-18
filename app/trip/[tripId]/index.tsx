import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  Switch,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, Stack, useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ColorPicker } from "@/components/ColorPicker";
import { DateField } from "@/components/DateField";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { createId } from "@/lib/ids";
import { sortLegsByDate } from "@/lib/legs";
import { useAccentColor, useTripTheme } from "@/providers/TripThemeProvider";
import { getTrip, updateTrip } from "@/services/trips";
import { BRAND } from "@/theme/palette";
import type { Trip, TripLeg } from "@/types/models";

function formatTripDates(trip: Trip): string | null {
  if (trip.datesTbd) return "Dates TBD";
  if (!trip.startDate && !trip.endDate) return null;
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };
  const start = trip.startDate
    ? new Date(`${trip.startDate}T12:00:00`).toLocaleDateString(undefined, opts)
    : null;
  const end = trip.endDate
    ? new Date(`${trip.endDate}T12:00:00`).toLocaleDateString(undefined, {
        ...opts,
        year: "numeric",
      })
    : null;
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

function formatLegDates(leg: TripLeg): string | null {
  if (!leg.startDate && !leg.endDate) return null;
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };
  const start = leg.startDate
    ? new Date(`${leg.startDate}T12:00:00`).toLocaleDateString(undefined, opts)
    : null;
  const end = leg.endDate
    ? new Date(`${leg.endDate}T12:00:00`).toLocaleDateString(undefined, {
        ...opts,
        year: "numeric",
      })
    : null;
  if (start && end) return `${start} – ${end}`;
  if (start) return `From ${start}`;
  if (end) return `Until ${end}`;
  return null;
}

function updateLeg(
  legs: TripLeg[],
  legId: string,
  patch: Partial<TripLeg>
): TripLeg[] {
  return legs.map((leg) => (leg.id === legId ? { ...leg, ...patch } : leg));
}

function ymdDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  return new Date(`${value}T00:00:00`);
}

/** Earliest of the given YMD strings (or undefined if none). */
function earliestYmd(
  ...values: (string | null | undefined)[]
): Date | undefined {
  const dates = values.filter((v): v is string => Boolean(v)).sort();
  return dates.length ? ymdDate(dates[0]) : undefined;
}

/** Latest of the given YMD strings (or undefined if none). */
function latestYmd(
  ...values: (string | null | undefined)[]
): Date | undefined {
  const dates = values.filter((v): v is string => Boolean(v)).sort();
  return dates.length ? ymdDate(dates[dates.length - 1]) : undefined;
}

function clampYmdToTrip(
  ymd: string,
  tripStart: string | null,
  tripEnd: string | null,
  datesTbd: boolean
): string {
  if (datesTbd) return ymd;
  let next = ymd;
  if (tripStart && next < tripStart) next = tripStart;
  if (tripEnd && next > tripEnd) next = tripEnd;
  return next;
}

export default function TripOverviewScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editName, setEditName] = useState("");
  const [editStart, setEditStart] = useState<string | null>(null);
  const [editEnd, setEditEnd] = useState<string | null>(null);
  const [editDatesTbd, setEditDatesTbd] = useState(false);
  const [editLegs, setEditLegs] = useState<TripLeg[]>([]);
  const [editAccentColor, setEditAccentColor] = useState<string>(BRAND.accent);
  const [editCoverPhotoUri, setEditCoverPhotoUri] = useState<string | null>(
    null
  );
  const [newCity, setNewCity] = useState("");
  const accent = useAccentColor();
  const { setAccentOverride } = useTripTheme();

  const load = useCallback(async () => {
    if (!tripId) return;
    setLoading(true);
    const data = await getTrip(tripId);
    setTrip(data);
    setLoading(false);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  function beginEditing() {
    if (!trip) return;
    setEditName(trip.name);
    setEditStart(trip.startDate ?? null);
    setEditEnd(trip.endDate ?? null);
    setEditDatesTbd(trip.datesTbd);
    setEditLegs(sortLegsByDate(trip.legs.map((leg) => ({ ...leg }))));
    setEditAccentColor(trip.accentColor ?? BRAND.accent);
    setEditCoverPhotoUri(trip.coverPhotoUri ?? null);
    setNewCity("");
    setEditing(true);
  }

  async function saveEdits() {
    if (!trip || !tripId) return;
    if (!editName.trim()) {
      Alert.alert("Name required", "Give the trip a name.");
      return;
    }
    if (
      !editDatesTbd &&
      editStart &&
      editEnd &&
      editEnd < editStart
    ) {
      Alert.alert("Invalid dates", "End date must be on or after the start date.");
      return;
    }
    for (const leg of editLegs) {
      if (leg.startDate && leg.endDate && leg.endDate < leg.startDate) {
        Alert.alert(
          "Invalid leg dates",
          `${leg.city}: end date must be on or after the start date.`
        );
        return;
      }
      if (!editDatesTbd) {
        if (editStart && leg.startDate && leg.startDate < editStart) {
          Alert.alert(
            "Invalid leg dates",
            `${leg.city}: arrive must be on or after the trip start.`
          );
          return;
        }
        if (editEnd && leg.endDate && leg.endDate > editEnd) {
          Alert.alert(
            "Invalid leg dates",
            `${leg.city}: leave must be on or before the trip end.`
          );
          return;
        }
        if (editStart && leg.endDate && leg.endDate < editStart) {
          Alert.alert(
            "Invalid leg dates",
            `${leg.city}: leave must be within the trip dates.`
          );
          return;
        }
        if (editEnd && leg.startDate && leg.startDate > editEnd) {
          Alert.alert(
            "Invalid leg dates",
            `${leg.city}: arrive must be within the trip dates.`
          );
          return;
        }
      }
    }
    setSaving(true);
    try {
      const updated = await updateTrip(tripId, {
        name: editName.trim(),
        startDate: editDatesTbd ? null : editStart,
        endDate: editDatesTbd ? null : editEnd,
        datesTbd: editDatesTbd,
        legs: sortLegsByDate(editLegs),
        accentColor: editAccentColor,
        coverPhotoUri: editCoverPhotoUri,
      });
      setTrip(updated);
      setAccentOverride(updated.accentColor ?? BRAND.accent);
      await load();
      setEditing(false);
    } catch (error) {
      Alert.alert(
        "Could not save trip",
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

  if (!trip) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="font-sans-bold text-xl text-ink">Trip not found</Text>
      </View>
    );
  }

  const dateLabel = formatTripDates(trip);
  const sortedLegs = sortLegsByDate(trip.legs);
  const tripMin = !editDatesTbd ? ymdDate(editStart) : undefined;
  const tripMax = !editDatesTbd ? ymdDate(editEnd) : undefined;

  return (
    <>
      <Stack.Screen
        options={{
          title: "Trip",
          headerRight: () => (
            <View className="flex-row items-center">
              <AnimatedPressable
                onPress={() => router.push(`/trip/${tripId}/settings`)}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Trip settings"
                scaleTo={0.9}
                className="px-2 py-1"
              >
                <Ionicons name="settings-outline" size={22} color={accent} />
              </AnimatedPressable>
              <Pressable
                onPress={() => {
                  if (editing) {
                    setAccentOverride(trip.accentColor ?? BRAND.accent);
                    setEditing(false);
                  } else {
                    beginEditing();
                  }
                }}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={editing ? "Cancel editing" : "Edit trip"}
                className="px-3 py-1"
              >
                <Ionicons
                  name={editing ? "close-outline" : "create-outline"}
                  size={24}
                  color={accent}
                />
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-16 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        <View
          className={`mb-8 overflow-hidden rounded-[28px] ${
            trip.coverPhotoUri ? "" : "bg-accent"
          }`}
        >
          {trip.coverPhotoUri ? (
            <>
              <Image
                source={{ uri: trip.coverPhotoUri }}
                className="absolute inset-0 h-full w-full"
                resizeMode="cover"
              />
              <View className="absolute inset-0 bg-black/35" />
            </>
          ) : null}
          <View className="px-6 py-8">
            <Text className="font-sans text-xs uppercase tracking-[0.18em] text-white/80">
              Your trip
            </Text>
            <Text className="mt-3 font-sans-bold text-3xl tracking-tight text-white">
              {trip.name}
            </Text>
            <View className="mt-4 flex-row flex-wrap items-center gap-2">
              {dateLabel ? (
                <View className="rounded-full bg-white/15 px-3 py-1.5">
                  <Text className="font-sans-medium text-xs text-white">
                    {dateLabel}
                  </Text>
                </View>
              ) : null}
              <View className="rounded-full bg-white/15 px-3 py-1.5">
                <Text className="font-sans-medium text-xs text-white">
                  {trip.members.length} member
                  {trip.members.length === 1 ? "" : "s"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {editing ? (
          <View className="mb-5 rounded-panel border border-accent bg-card p-5">
            <Field
              label="Trip name"
              value={editName}
              onChangeText={setEditName}
              placeholder="Lisbon with friends"
            />

            <Text className="mb-3 font-sans-medium text-sm uppercase tracking-wide text-muted">
              Dates
            </Text>
            <View className="mb-4 flex-row items-center justify-between rounded-card border border-line px-4 py-3">
              <Text className="font-sans-medium text-sm text-ink">
                Dates TBD
              </Text>
              <Switch
                value={editDatesTbd}
                onValueChange={setEditDatesTbd}
                trackColor={{ false: BRAND.line, true: accent }}
                thumbColor="#FFFFFF"
              />
            </View>
            {!editDatesTbd ? (
              <>
                <DateField
                  label="Start date"
                  value={editStart}
                  onChange={setEditStart}
                  maximumDate={tripMax}
                />
                <DateField
                  label="End date"
                  value={editEnd}
                  onChange={setEditEnd}
                  minimumDate={
                    editStart ? new Date(`${editStart}T00:00:00`) : undefined
                  }
                />
              </>
            ) : null}

            <Text className="mb-3 mt-2 font-sans-medium text-sm uppercase tracking-wide text-muted">
              Legs
            </Text>
            <View className="mb-3 gap-3">
              {editLegs.map((leg) => (
                <View
                  key={leg.id}
                  className="rounded-card border border-line bg-canvas px-4 py-3"
                >
                  <View className="mb-2 flex-row items-center justify-between gap-3">
                    <Text className="flex-1 font-sans-medium text-base text-ink">
                      {leg.city}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setEditLegs((prev) =>
                          prev.filter((item) => item.id !== leg.id)
                        )
                      }
                      hitSlop={8}
                    >
                      <Text className="font-sans-medium text-sm text-terracotta">
                        Remove
                      </Text>
                    </Pressable>
                  </View>
                  <DateField
                    label="Arrive"
                    value={leg.startDate}
                    onChange={(ymd) => {
                      const arrive = clampYmdToTrip(
                        ymd,
                        editStart,
                        editEnd,
                        editDatesTbd
                      );
                      setEditLegs((prev) =>
                        sortLegsByDate(
                          updateLeg(prev, leg.id, {
                            startDate: arrive,
                            endDate:
                              leg.endDate && leg.endDate < arrive
                                ? arrive
                                : leg.endDate
                                  ? clampYmdToTrip(
                                      leg.endDate,
                                      editStart,
                                      editEnd,
                                      editDatesTbd
                                    )
                                  : leg.endDate,
                          })
                        )
                      );
                    }}
                    minimumDate={tripMin}
                    maximumDate={earliestYmd(
                      leg.endDate,
                      editDatesTbd ? null : editEnd
                    )}
                  />
                  <DateField
                    label="Leave"
                    value={leg.endDate}
                    onChange={(ymd) => {
                      const leave = clampYmdToTrip(
                        ymd,
                        editStart,
                        editEnd,
                        editDatesTbd
                      );
                      setEditLegs((prev) =>
                        sortLegsByDate(
                          updateLeg(prev, leg.id, {
                            endDate:
                              leg.startDate && leave < leg.startDate
                                ? leg.startDate
                                : leave,
                          })
                        )
                      );
                    }}
                    minimumDate={latestYmd(
                      leg.startDate,
                      editDatesTbd ? null : editStart
                    )}
                    maximumDate={tripMax}
                  />
                </View>
              ))}
            </View>
            <Field
              label="Add city"
              value={newCity}
              onChangeText={setNewCity}
              placeholder="Lisbon"
            />
            <Button
              label="Add leg"
              variant="secondary"
              onPress={() => {
                if (!newCity.trim()) return;
                setEditLegs((prev) =>
                  sortLegsByDate([
                    ...prev,
                    {
                      id: createId("leg"),
                      city: newCity.trim(),
                      startDate: null,
                      endDate: null,
                    },
                  ])
                );
                setNewCity("");
              }}
            />

            <View className="mb-4 mt-4 flex-row gap-3">
              <View className="flex-1">
                <Button
                  label={editCoverPhotoUri ? "Cover set ✓" : "Cover photo"}
                  variant={editCoverPhotoUri ? "primary" : "secondary"}
                  onPress={async () => {
                    const result = await ImagePicker.launchImageLibraryAsync({
                      mediaTypes: ["images"],
                      quality: 0.85,
                    });
                    if (!result.canceled && result.assets[0]) {
                      setEditCoverPhotoUri(result.assets[0].uri);
                    }
                  }}
                />
              </View>
              {editCoverPhotoUri ? (
                <View className="flex-1">
                  <Button
                    label="Remove cover"
                    variant="ghost"
                    onPress={() => setEditCoverPhotoUri(null)}
                  />
                </View>
              ) : null}
            </View>

            <View className="mt-4">
              <ColorPicker
                value={editAccentColor}
                onChange={(hex) => {
                  setEditAccentColor(hex);
                  setAccentOverride(hex);
                }}
              />
            </View>

            <View className="mt-2">
              <Button
                label={saving ? "Saving…" : "Save trip"}
                disabled={saving}
                onPress={saveEdits}
              />
            </View>
          </View>
        ) : (
          <View className="mb-5 rounded-panel border border-line bg-card p-5">
            <Text className="mb-3 font-sans-medium text-sm uppercase tracking-wide text-muted">
              Legs
            </Text>
            {sortedLegs.length === 0 ? (
              <Text className="font-sans text-base text-muted">
                No cities yet — tap Edit to add legs.
              </Text>
            ) : (
              <View className="flex-row flex-wrap justify-between gap-y-3">
                {sortedLegs.map((leg) => {
                  const legDates = formatLegDates(leg);
                  return (
                    <View
                      key={leg.id}
                      className="w-[48%] rounded-card border border-accent/15 bg-accent-soft px-3.5 py-3.5"
                    >
                      <Text className="font-sans-bold text-lg text-ink">
                        {leg.city}
                      </Text>
                      {legDates ? (
                        <Text className="mt-1.5 font-sans text-xs leading-4 text-accent">
                          {legDates}
                        </Text>
                      ) : (
                        <Text className="mt-1.5 font-sans text-xs text-muted">
                          Dates open
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <View className="mb-5 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Invite code
          </Text>
          <Text className="mt-2 font-sans-bold text-2xl text-ink">
            {trip.inviteCode}
          </Text>
          <Text className="mt-2 font-sans text-sm leading-5 text-muted">
            Share this code so friends can join as editors.
          </Text>
          <View className="mt-4">
            <Button
              label="Share invite"
              variant="secondary"
              onPress={() =>
                Share.share({
                  message: `Join my trip "${trip.name}" on Travel Book with code ${trip.inviteCode}`,
                })
              }
            />
          </View>
        </View>

        <View className="mb-5 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Members
          </Text>
          {trip.members.map((m) => (
            <View
              key={m.uid}
              className="mt-3 flex-row items-center justify-between"
            >
              <Text className="font-sans text-base text-ink">{m.displayName}</Text>
              <Text className="font-sans text-sm capitalize text-muted">
                {m.role}
              </Text>
            </View>
          ))}
        </View>

        <View className="mb-5 rounded-panel border border-line bg-card p-5">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Balances
          </Text>
          {trip.balances.length === 0 ? (
            <Text className="mt-2 font-sans text-base text-muted">
              Settled up — no open debts.
            </Text>
          ) : (
            trip.balances.map((b, idx) => {
              const from =
                trip.members.find((m) => m.uid === b.fromUid)?.displayName ??
                "Someone";
              const to =
                trip.members.find((m) => m.uid === b.toUid)?.displayName ??
                "Someone";
              return (
                <Text
                  key={`${b.fromUid}-${b.toUid}-${idx}`}
                  className="mt-2 font-sans text-base text-ink"
                >
                  {from} owes {to} ${b.amount.toFixed(2)}
                </Text>
              );
            })
          )}
        </View>

        <Pressable onPress={load} className="mt-2">
          <Text className="text-center font-sans text-sm text-muted">
            Refresh
          </Text>
        </Pressable>
      </ScrollView>
    </>
  );
}
