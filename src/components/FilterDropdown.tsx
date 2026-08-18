import { useMemo, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import type { SelectOption } from "@/components/SelectField";
import { BRAND } from "@/theme/palette";

type BaseProps<T extends string> = {
  title: string;
  options: SelectOption<T>[];
};

type MultiProps<T extends string> = BaseProps<T> & {
  multiple: true;
  values: T[];
  onChange: (values: T[]) => void;
};

type SingleProps<T extends string> = BaseProps<T> & {
  multiple?: false;
  value: T;
  onChange: (value: T) => void;
};

type Props<T extends string> = MultiProps<T> | SingleProps<T>;

function Bubble<T extends string>({
  option,
  active,
  onPress,
}: {
  option: SelectOption<T>;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`rounded-full px-3 py-1.5 ${
        active ? "bg-ink" : "border border-line bg-card"
      }`}
    >
      <Text
        className={`font-sans-medium text-sm ${
          active ? "text-white" : "text-ink"
        }`}
      >
        {option.label}
      </Text>
    </Pressable>
  );
}

/** Filter chip that opens a sheet of compact label bubbles. */
export function FilterDropdown<T extends string>(props: Props<T>) {
  const { title, options } = props;
  const multiple = props.multiple === true;
  const [open, setOpen] = useState(false);

  const selectedCount = multiple ? props.values.length : 0;
  const active = multiple ? selectedCount > 0 : false;
  const singleValue = multiple ? undefined : props.value;
  const chipLabel = useMemo(() => {
    if (multiple) {
      return selectedCount > 0 ? `${title} · ${selectedCount}` : title;
    }
    return options.find((o) => o.value === singleValue)?.label ?? title;
  }, [multiple, options, selectedCount, singleValue, title]);

  function toggleMulti(next: T) {
    if (!multiple) return;
    const current = props.values;
    props.onChange(
      current.includes(next)
        ? current.filter((v) => v !== next)
        : [...current, next]
    );
  }

  return (
    <>
      <AnimatedPressable
        onPress={() => setOpen(true)}
        scaleTo={0.96}
        accessibilityRole="button"
        accessibilityLabel={chipLabel}
        className={`flex-row items-center gap-1.5 rounded-full px-4 py-2.5 ${
          active ? "bg-ink" : "bg-white"
        }`}
      >
        <Text
          className={`font-sans-medium text-sm ${
            active ? "text-white" : "text-ink"
          }`}
        >
          {chipLabel}
        </Text>
        <Ionicons
          name="chevron-down"
          size={14}
          color={active ? "#FFFFFF" : BRAND.ink}
        />
      </AnimatedPressable>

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
            <Text className="mb-3 font-sans-bold text-xl text-ink">{title}</Text>
            <View className="flex-row flex-wrap gap-2">
              {options.map((option) => {
                const isActive = multiple
                  ? props.values.includes(option.value)
                  : props.value === option.value;
                return (
                  <Bubble
                    key={option.value}
                    option={option}
                    active={isActive}
                    onPress={() => {
                      if (multiple) {
                        toggleMulti(option.value);
                        return;
                      }
                      props.onChange(option.value);
                      setOpen(false);
                    }}
                  />
                );
              })}
            </View>
            <Pressable onPress={() => setOpen(false)} className="mt-4 py-3">
              <Text className="text-center font-sans-medium text-ink">
                Done
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
