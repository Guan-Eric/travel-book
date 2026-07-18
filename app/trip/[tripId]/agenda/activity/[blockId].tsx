import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  router,
  Stack,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { AddressField } from "@/components/AddressField";
import { AddressLink } from "@/components/AddressLink";
import { AttachmentsField } from "@/components/AttachmentsField";
import { AttachmentsGallery } from "@/components/AttachmentsGallery";
import { Field } from "@/components/Field";
import { TimeField, formatTimeDisplay } from "@/components/TimeField";
import { Button } from "@/components/ui";
import { paramToString, useTripId } from "@/hooks/useTripId";
import { extractAddressFromMapsLink, openExternalUrl } from "@/lib/links";
import { useAuth } from "@/providers/AuthProvider";
import {
  deleteAgendaBlock,
  findAgendaBlock,
  updateAgendaBlock,
} from "@/services/agenda";
import {
  pendingFromAttachments,
  uploadAttachments,
  type PendingAttachment,
} from "@/services/attachments";
import { getTrip } from "@/services/trips";
import type { AgendaBlock, AgendaDay } from "@/types/models";

export default function AgendaActivityScreen() {
  const tripId = useTripId();
  const params = useLocalSearchParams<{ blockId?: string | string[] }>();
  const blockId = paramToString(params.blockId);
  const { user } = useAuth();
  const [day, setDay] = useState<AgendaDay | null>(null);
  const [block, setBlock] = useState<AgendaBlock | null>(null);
  const [cityHint, setCityHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [link, setLink] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);

  const load = useCallback(async () => {
    if (!blockId) return;
    const [found, trip] = await Promise.all([
      findAgendaBlock(tripId, blockId),
      getTrip(tripId),
    ]);
    if (!found) {
      setDay(null);
      setBlock(null);
      return;
    }
    setDay(found.day);
    setBlock(found.block);
    setCityHint(
      trip?.legs.map((leg) => leg.city).filter(Boolean).join(", ") ?? ""
    );
  }, [blockId, tripId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(console.error)
        .finally(() => setLoading(false));
    }, [load])
  );

  useEffect(() => {
    if (block?.generated && block.sourceBookingId) {
      router.replace({
        pathname: "/trip/[tripId]/agenda/[bookingId]",
        params: { tripId, bookingId: block.sourceBookingId },
      });
    }
  }, [block, tripId]);

  function beginEditing() {
    if (!block) return;
    setTitle(block.title);
    setNote(block.note ?? "");
    setTime(block.time ?? null);
    setAddress(block.address ?? "");
    setLink(block.link ?? "");
    setAttachments(pendingFromAttachments(block.attachments ?? []));
    setEditing(true);
  }

  async function save() {
    if (!day || !block || !user || !title.trim()) return;
    setSaving(true);
    try {
      const uploaded = await uploadAttachments({
        tripId,
        uid: user.uid,
        items: attachments,
      });
      await updateAgendaBlock({
        tripId,
        dayId: day.id,
        blockId: block.id,
        changes: {
          title,
          note: note || null,
          time,
          address: address || null,
          link: link || null,
          attachments: uploaded,
        },
      });
      setEditing(false);
      await load();
    } catch (error) {
      Alert.alert(
        "Could not update activity",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading || (block?.generated && block.sourceBookingId)) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color="#2F5D50" />
      </View>
    );
  }

  if (!day || !block) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Text className="font-display text-xl text-ink">Activity not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: block.title }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        {editing ? (
          <View className="rounded-panel border border-line bg-card p-4">
            <Field label="Title" value={title} onChangeText={setTitle} />
            <TimeField label="Time" value={time} onChange={setTime} />
            <Field
              label="Notes"
              value={note}
              onChangeText={setNote}
              multiline
            />
            <AddressField
              value={address}
              onChange={setAddress}
              tripId={tripId}
              link={link}
              queryHint={title}
              cityHint={cityHint}
              disabled={saving}
            />
            <Field
              label="Link"
              value={link}
              onChangeText={(text) => {
                setLink(text);
                const extracted = extractAddressFromMapsLink(text);
                if (!address && extracted) setAddress(extracted);
              }}
              autoCapitalize="none"
            />
            <AttachmentsField
              attachments={attachments}
              onChange={setAttachments}
              disabled={saving}
            />
            <View className="gap-2">
              <Button
                label={saving ? "Saving…" : "Save changes"}
                onPress={save}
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
              {day.dayLabel}
              {day.date ? ` · ${day.date}` : ""}
            </Text>
            <Text className="mt-2 font-display text-3xl text-ink">
              {block.title}
            </Text>
            <Text className="mt-2 font-sans text-base text-muted">
              {formatTimeDisplay(block.time) ?? "No time set"}
            </Text>
            {block.note ? (
              <Text className="mt-3 font-sans text-base leading-6 text-ink">
                {block.note}
              </Text>
            ) : null}
            <AddressLink address={block.address} />
            {block.link ? (
              <Pressable
                className="mt-3"
                onPress={() => openExternalUrl(block.link!)}
              >
                <Text className="font-sans text-base text-accent underline">
                  Open link
                </Text>
              </Pressable>
            ) : null}
            <AttachmentsGallery attachments={block.attachments ?? []} />
            <View className="mt-5 gap-2">
              <Button
                label="Edit activity"
                variant="secondary"
                onPress={beginEditing}
              />
              <Button
                label="Delete activity"
                variant="ghost"
                onPress={() =>
                  Alert.alert(
                    "Delete activity?",
                    "This removes the plan from the agenda day.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: async () => {
                          try {
                            await deleteAgendaBlock({
                              tripId,
                              dayId: day.id,
                              blockId: block.id,
                            });
                            router.back();
                          } catch (error) {
                            Alert.alert(
                              "Could not delete",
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
          </>
        )}
      </ScrollView>
    </>
  );
}
