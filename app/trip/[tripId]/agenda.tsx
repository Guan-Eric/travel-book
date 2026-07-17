import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { Field } from "@/components/Field";
import { Button } from "@/components/ui";
import {
  addAgendaBlock,
  createAgendaDay,
  listAgenda,
  reorderAgendaBlocks,
} from "@/services/agenda";
import type { AgendaDay } from "@/types/models";

export default function AgendaScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const [days, setDays] = useState<AgendaDay[]>([]);
  const [dayLabel, setDayLabel] = useState("");
  const [blockTitle, setBlockTitle] = useState("");
  const [timeHint, setTimeHint] = useState("");
  const [activeDayId, setActiveDayId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!tripId) return;
    const data = await listAgenda(tripId);
    setDays(data);
    setActiveDayId((current) => current ?? data[0]?.id ?? null);
  }, [tripId]);

  useFocusEffect(
    useCallback(() => {
      load().catch(console.error);
    }, [load])
  );

  const activeDay = days.find((d) => d.id === activeDayId) ?? days[0];

  return (
    <ScrollView className="flex-1 bg-canvas px-5" contentContainerClassName="pb-12 pt-2">
      <Text className="mb-4 font-sans text-base leading-6 text-muted">
        Loose day-by-day blocks — not minute-precise. Reorder by moving a block up.
      </Text>

      <View className="mb-6 rounded-panel border border-line bg-card p-4">
        <Field
          label="New day label"
          value={dayLabel}
          onChangeText={setDayLabel}
          placeholder="Day 1 · Arrive Lisbon"
        />
        <Button
          label="Add day"
          onPress={async () => {
            if (!tripId || !dayLabel.trim()) return;
            const day = await createAgendaDay({ tripId, dayLabel });
            setDayLabel("");
            setActiveDayId(day.id);
            await load();
          }}
        />
      </View>

      <View className="mb-4 flex-row flex-wrap gap-2">
        {days.map((d) => (
          <Pressable
            key={d.id}
            onPress={() => setActiveDayId(d.id)}
            className={`rounded-full px-3 py-1.5 ${activeDay?.id === d.id ? "bg-accent" : "bg-accent-soft"}`}
          >
            <Text
              className={`font-sans-medium text-sm ${activeDay?.id === d.id ? "text-white" : "text-accent"}`}
            >
              {d.dayLabel}
            </Text>
          </Pressable>
        ))}
      </View>

      {activeDay ? (
        <View className="rounded-panel border border-line bg-card p-4">
          <Text className="mb-3 font-display text-xl text-ink">{activeDay.dayLabel}</Text>

          {activeDay.blocks
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((block, index, arr) => (
              <View
                key={block.id}
                className="mb-3 flex-row items-start justify-between border-b border-line pb-3"
              >
                <View className="flex-1 pr-3">
                  <Text className="font-sans-medium text-base text-ink">{block.title}</Text>
                  {block.timeHint ? (
                    <Text className="mt-1 font-sans text-sm text-muted">{block.timeHint}</Text>
                  ) : null}
                  {block.note ? (
                    <Text className="mt-1 font-sans text-sm text-muted">{block.note}</Text>
                  ) : null}
                </View>
                {index > 0 ? (
                  <Pressable
                    onPress={async () => {
                      if (!tripId) return;
                      const ordered = arr.map((b) => b.id);
                      const prev = ordered[index - 1]!;
                      ordered[index - 1] = block.id;
                      ordered[index] = prev;
                      await reorderAgendaBlocks({
                        tripId,
                        dayId: activeDay.id,
                        blockIds: ordered,
                      });
                      await load();
                    }}
                  >
                    <Text className="font-sans text-sm text-accent">Move up</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}

          <Field
            label="Block title"
            value={blockTitle}
            onChangeText={setBlockTitle}
            placeholder="Morning museum"
          />
          <Field
            label="Time hint"
            value={timeHint}
            onChangeText={setTimeHint}
            placeholder="afternoon / 7pm dinner"
          />
          <Button
            label="Add block"
            variant="secondary"
            onPress={async () => {
              if (!tripId || !blockTitle.trim()) return;
              await addAgendaBlock({
                tripId,
                dayId: activeDay.id,
                title: blockTitle,
                timeHint: timeHint || null,
              });
              setBlockTitle("");
              setTimeHint("");
              await load();
            }}
          />
        </View>
      ) : (
        <Text className="font-sans text-base text-muted">Add a day to start the agenda.</Text>
      )}
    </ScrollView>
  );
}
