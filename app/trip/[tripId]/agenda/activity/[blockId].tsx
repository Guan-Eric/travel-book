import { useCallback, useEffect, useState } from "react";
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
} from "expo-router";
import { AddressField } from "@/components/AddressField";
import { AttachmentsField } from "@/components/AttachmentsField";
import { Field } from "@/components/Field";
import { SelectField } from "@/components/SelectField";
import { TimeField } from "@/components/TimeField";
import { Button } from "@/components/ui";
import { paramToString, useTripId } from "@/hooks/useTripId";
import { useAuth } from "@/providers/AuthProvider";
import { useAccentColor } from "@/providers/TripThemeProvider";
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
import type { AgendaBlock, AgendaDay, ProposalType } from "@/types/models";

const AGENDA_TYPE_OPTIONS: { value: ProposalType | ""; label: string }[] = [
  { value: "", label: "None (optional)" },
  { value: "hotel", label: "Hotel" },
  { value: "flight", label: "Transport" },
  { value: "activity", label: "Activity" },
  { value: "food", label: "Food" },
];

export default function AgendaActivityScreen() {
  const accent = useAccentColor();
  const tripId = useTripId();
  const params = useLocalSearchParams<{ blockId?: string | string[] }>();
  const blockId = paramToString(params.blockId);
  const { user } = useAuth();
  const [day, setDay] = useState<AgendaDay | null>(null);
  const [block, setBlock] = useState<AgendaBlock | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<ProposalType | "">("");
  const [note, setNote] = useState("");
  const [time, setTime] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [link, setLink] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);

  const load = useCallback(async () => {
    if (!blockId) return;
    const found = await findAgendaBlock(tripId, blockId);
    if (!found) {
      setDay(null);
      setBlock(null);
      return;
    }
    setDay(found.day);
    setBlock(found.block);
    setTitle(found.block.title);
    setType(found.block.type ?? "");
    setNote(found.block.note ?? "");
    setTime(found.block.time ?? null);
    setAddress(found.block.address ?? "");
    setLink(found.block.link ?? "");
    setAttachments(pendingFromAttachments(found.block.attachments ?? []));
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
          type: type || null,
          note: note || null,
          time,
          address: address || null,
          link: link || null,
          attachments: uploaded,
        },
      });
      router.back();
    } catch (error) {
      Alert.alert(
        "Could not update activity",
        error instanceof Error ? error.message : "Unknown error"
      );
    } finally {
      setSaving(false);
    }
  }

  function onDelete() {
    if (!day || !block) return;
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
                error instanceof Error ? error.message : "Unknown error"
              );
            }
          },
        },
      ]
    );
  }

  if (loading || (block?.generated && block.sourceBookingId)) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator color={accent} />
      </View>
    );
  }

  if (!day || !block) {
    return (
      <View className="flex-1 items-center justify-center bg-canvas">
        <Text className="font-sans-bold text-xl text-ink">Activity not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView
        className="flex-1 bg-canvas px-5"
        contentContainerClassName="pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        <View className="rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-sans text-xs uppercase tracking-wide text-muted">
            {day.dayLabel}
            {day.date ? ` · ${day.date}` : ""}
          </Text>
          <Field label="Title" value={title} onChangeText={setTitle} />
          <SelectField
            label="Type"
            value={type}
            options={AGENDA_TYPE_OPTIONS}
            onChange={setType}
          />
          <TimeField label="Time" value={time} onChange={setTime} />
          <Field label="Notes" value={note} onChangeText={setNote} multiline />
          <AddressField
            value={address}
            onChange={setAddress}
            disabled={saving}
          />
          <Field
            label="Link"
            value={link}
            onChangeText={setLink}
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
              label="Delete plan"
              variant="ghost"
              onPress={onDelete}
              disabled={saving}
            />
          </View>
        </View>
      </ScrollView>
    </>
  );
}
