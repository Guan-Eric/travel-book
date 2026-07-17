import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

export type SelectOption<T extends string> = {
  value: T;
  label: string;
};

type Props<T extends string> = {
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
};

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(
    () => options.find((o) => o.value === value)?.label ?? value,
    [options, value]
  );

  return (
    <View className="mb-4 gap-2">
      <Text className="font-sans-medium text-sm text-muted">{label}</Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={`flex-row items-center justify-between rounded-card border border-line bg-card px-4 py-3.5 ${
          disabled ? "opacity-40" : ""
        }`}
      >
        <Text className="font-sans text-base capitalize text-ink">{selected}</Text>
        <Text className="font-sans text-muted">▾</Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/40"
          onPress={() => setOpen(false)}
        >
          <Pressable
            className="rounded-t-panel bg-canvas px-5 pb-10 pt-4"
            onPress={(e) => e.stopPropagation()}
          >
            <Text className="mb-3 font-display text-xl text-ink">{label}</Text>
            <ScrollView className="max-h-80">
              {options.map((option) => {
                const active = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                    className={`mb-2 rounded-card px-4 py-3.5 ${
                      active ? "bg-accent" : "bg-card border border-line"
                    }`}
                  >
                    <Text
                      className={`font-sans-medium text-base capitalize ${
                        active ? "text-white" : "text-ink"
                      }`}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable onPress={() => setOpen(false)} className="mt-2 py-3">
              <Text className="text-center font-sans-medium text-muted">Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
