import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  Switch,
  Text,
  View,
} from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import { useTripId } from "@/hooks/useTripId";
import { useAuth } from "@/providers/AuthProvider";
import { useAccentColor } from "@/providers/TripThemeProvider";
import {
  DEFAULT_NOTIFICATION_PREFS,
  getMemberPrefs,
  updateMemberPrefs,
  type TripNotificationPrefs,
} from "@/services/memberPrefs";
import { deleteTrip, getTrip, leaveTrip, updateTrip } from "@/services/trips";
import type { Trip } from "@/types/models";

const NOTIF_ROWS: {
  key: keyof TripNotificationPrefs;
  label: string;
  hint: string;
}[] = [
  {
    key: "expenses",
    label: "Expenses & payments",
    hint: "When someone adds an expense or settles up",
  },
  {
    key: "agenda",
    label: "Agenda changes",
    hint: "When the itinerary is updated",
  },
  {
    key: "proposals",
    label: "Proposals & votes",
    hint: "When someone posts or votes in planning",
  },
  {
    key: "bookings",
    label: "Bookings",
    hint: "When a booking is added or changed",
  },
];

export default function TripSettingsScreen() {
  const tripId = useTripId();
  const router = useRouter();
  const { user } = useAuth();
  const accent = useAccentColor();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [name, setName] = useState("");
  const [notifications, setNotifications] = useState<TripNotificationPrefs>({
    ...DEFAULT_NOTIFICATION_PREFS,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!tripId || !user) return;
    setLoading(true);
    try {
      const [t, prefs] = await Promise.all([
        getTrip(tripId),
        getMemberPrefs(tripId, user.uid),
      ]);
      setTrip(t);
      setName(t?.name ?? "");
      setNotifications(prefs.notifications);
    } finally {
      setLoading(false);
    }
  }, [tripId, user]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  async function saveName() {
    if (!trip || !name.trim()) return;
    try {
      setSaving(true);
      const next = await updateTrip(trip.id, { name: name.trim() });
      setTrip(next);
    } catch (error) {
      Alert.alert(
        "Could not rename trip",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleNotif(
    key: keyof TripNotificationPrefs,
    value: boolean
  ) {
    if (!user || !tripId) return;
    const next = { ...notifications, [key]: value };
    setNotifications(next);
    try {
      await updateMemberPrefs(tripId, user.uid, { [key]: value });
    } catch (error) {
      setNotifications(notifications);
      Alert.alert(
        "Could not save preference",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  function onLeave() {
    if (!user || !trip) return;
    Alert.alert(
      "Leave trip?",
      "You’ll lose access until someone invites you again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);
              await leaveTrip(trip.id, user.uid);
              router.replace("/");
            } catch (error) {
              Alert.alert(
                "Could not leave",
                error instanceof Error ? error.message : "Unknown error"
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  function onDelete() {
    if (!user || !trip) return;
    Alert.alert(
      "Delete trip?",
      "This permanently deletes expenses, bookings, agenda, and proposals.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);
              await deleteTrip(trip.id, user.uid);
              router.replace("/");
            } catch (error) {
              Alert.alert(
                "Could not delete",
                error instanceof Error ? error.message : "Unknown error"
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  if (!trip || !user) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas px-6">
        <Text className="font-display text-xl text-ink">Trip not found</Text>
      </View>
    );
  }

  const isOwner = trip.ownerId === user.uid;

  return (
    <>
      <Stack.Screen options={{ title: "Settings" }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
      >
        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-sans-medium text-sm uppercase tracking-wide text-muted">
            Trip
          </Text>
          <Field label="Name" value={name} onChangeText={setName} />
          <Button
            label={saving ? "Saving…" : "Save name"}
            disabled={saving || name.trim() === trip.name}
            onPress={() => saveName().catch(console.error)}
          />
        </View>

        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Members
          </Text>
          {trip.members.map((m) => (
            <View
              key={m.uid}
              className="mt-3 flex-row items-center justify-between"
            >
              <Text className="font-sans text-base text-ink">
                {m.displayName}
                {m.uid === user.uid ? " (you)" : ""}
              </Text>
              <Text className="font-sans text-sm capitalize text-muted">
                {m.role}
              </Text>
            </View>
          ))}
        </View>

        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Invite
          </Text>
          <Text className="mt-2 font-display text-3xl tracking-widest text-ink">
            {trip.inviteCode}
          </Text>
          <Text className="mt-2 font-sans text-sm text-muted">
            Share this code so friends can join as editors.
          </Text>
          <View className="mt-3">
            <Button
              label="Share invite"
              variant="secondary"
              onPress={() => {
                Share.share({
                  message: `Join my trip "${trip.name}" on Travel Book with code ${trip.inviteCode}`,
                }).catch(console.error);
              }}
            />
          </View>
        </View>

        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="font-sans-medium text-sm uppercase tracking-wide text-muted">
            Notifications
          </Text>
          <Text className="mt-2 mb-1 font-sans text-sm text-muted">
            Preferences are saved for this trip. Push delivery comes later.
          </Text>
          {NOTIF_ROWS.map((row) => (
            <View
              key={row.key}
              className="mt-3 flex-row items-center justify-between gap-3 border-t border-line pt-3"
            >
              <View className="flex-1">
                <Text className="font-sans-medium text-base text-ink">
                  {row.label}
                </Text>
                <Text className="mt-0.5 font-sans text-sm text-muted">
                  {row.hint}
                </Text>
              </View>
              <Switch
                value={notifications[row.key]}
                onValueChange={(value) =>
                  toggleNotif(row.key, value).catch(console.error)
                }
                trackColor={{ true: accent }}
              />
            </View>
          ))}
        </View>

        <View className="mb-5 rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-sans-medium text-sm uppercase tracking-wide text-muted">
            Danger zone
          </Text>
          {!isOwner ? (
            <Button
              label="Leave trip"
              variant="secondary"
              disabled={saving}
              onPress={onLeave}
            />
          ) : (
            <>
              <Text className="mb-3 font-sans text-sm text-muted">
                As owner, you can’t leave — delete the trip to remove it for
                everyone.
              </Text>
              <Button
                label="Delete trip"
                variant="secondary"
                disabled={saving}
                onPress={onDelete}
              />
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}
