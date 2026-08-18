import { useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

function parseHm(value?: string | null): Date {
  const date = new Date(2000, 0, 1, 12, 0);
  if (!value) return date;
  const [h, m] = value.split(":").map(Number);
  if (h == null || Number.isNaN(h)) return date;
  date.setHours(h, Number.isNaN(m ?? NaN) ? 0 : (m as number));
  return date;
}

function toHm(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function formatTimeDisplay(value?: string | null): string | null {
  if (!value) return null;
  return parseHm(value).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

type Props = {
  label: string;
  value?: string | null;
  onChange: (hm: string | null) => void;
  disabled?: boolean;
};

export function TimeField({ label, value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => parseHm(value));

  function openPicker() {
    setDraft(parseHm(value));
    setOpen(true);
  }

  function onAndroidPick(event: DateTimePickerEvent, date?: Date) {
    setOpen(false);
    if (event.type === "set" && date) onChange(toHm(date));
  }

  function confirmIos() {
    onChange(toHm(draft));
    setOpen(false);
  }

  return (
    <View className="mb-4 gap-2">
      <Text className="font-sans-medium text-sm text-muted">{label}</Text>
      <View className="flex-row items-center gap-3">
        <Pressable
          disabled={disabled}
          onPress={openPicker}
          className={`flex-1 rounded-card border border-line bg-card px-4 py-3.5 ${
            disabled ? "opacity-40" : ""
          }`}
        >
          <Text
            className={`font-sans text-base ${value ? "text-ink" : "text-muted"}`}
          >
            {formatTimeDisplay(value) ?? "Select time (optional)"}
          </Text>
        </Pressable>
        {value ? (
          <Pressable onPress={() => onChange(null)}>
            <Text className="font-sans text-sm text-accent">Clear</Text>
          </Pressable>
        ) : null}
      </View>

      {open && !disabled && Platform.OS === "android" ? (
        <DateTimePicker
          value={parseHm(value)}
          mode="time"
          display="default"
          onChange={onAndroidPick}
        />
      ) : null}

      {Platform.OS !== "android" ? (
        <Modal
          visible={open && !disabled}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
        >
          <Pressable
            className="flex-1 justify-end bg-black/40"
            onPress={() => setOpen(false)}
          >
            <Pressable
              className="rounded-t-panel bg-canvas px-4 pb-10 pt-4"
              onPress={(e) => e.stopPropagation()}
            >
              <Text className="mb-2 font-sans-bold text-xl text-ink">{label}</Text>
              <View className="items-center rounded-panel bg-card py-2">
                <DateTimePicker
                  value={draft}
                  mode="time"
                  display="spinner"
                  themeVariant="light"
                  onChange={(_e, date) => {
                    if (date) setDraft(date);
                  }}
                  style={{ alignSelf: "center" }}
                />
              </View>
              <View className="mt-4 flex-row gap-3">
                <View className="flex-1">
                  <Pressable
                    onPress={() => setOpen(false)}
                    className="rounded-card bg-accent-soft py-3.5"
                  >
                    <Text className="text-center font-sans-medium text-accent">
                      Cancel
                    </Text>
                  </Pressable>
                </View>
                <View className="flex-1">
                  <Pressable
                    onPress={confirmIos}
                    className="rounded-card bg-accent py-3.5"
                  >
                    <Text className="text-center font-sans-medium text-white">
                      Done
                    </Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}
