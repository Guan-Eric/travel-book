import { useState } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

function parseYmd(value?: string | null): Date {
  if (!value) return new Date();
  const [y, m, d] = value.split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function toYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplay(value?: string | null): string {
  if (!value) return "Select date";
  const date = parseYmd(value);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

type Props = {
  label: string;
  value?: string | null;
  onChange: (ymd: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  disabled?: boolean;
};

export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => parseYmd(value));

  function openPicker() {
    setDraft(parseYmd(value));
    setOpen(true);
  }

  function onAndroidPick(event: DateTimePickerEvent, date?: Date) {
    setOpen(false);
    if (event.type === "set" && date) onChange(toYmd(date));
  }

  function confirmIos() {
    onChange(toYmd(draft));
    setOpen(false);
  }

  return (
    <View className="mb-4 gap-2">
      <Text className="font-sans-medium text-sm text-muted">{label}</Text>
      <Pressable
        disabled={disabled}
        onPress={openPicker}
        className={`rounded-card border border-line bg-card px-4 py-3.5 ${
          disabled ? "opacity-40" : ""
        }`}
      >
        <Text
          className={`font-sans text-base ${value ? "text-ink" : "text-muted"}`}
        >
          {formatDisplay(value)}
        </Text>
      </Pressable>

      {open && !disabled && Platform.OS === "android" ? (
        <DateTimePicker
          value={parseYmd(value)}
          mode="date"
          display="calendar"
          onChange={onAndroidPick}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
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
                  mode="date"
                  display="inline"
                  themeVariant="light"
                  onChange={(_e, date) => {
                    if (date) setDraft(date);
                  }}
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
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
