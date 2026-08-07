import { Pressable, Text, View } from "react-native";
import {
  BRAND,
  TRIP_COLOR_PRESETS,
  normalizeHex,
  resolveAccentColor,
} from "@/theme/palette";

type Props = {
  value: string | null;
  onChange: (hex: string) => void;
  label?: string;
};

export function ColorPicker({
  value,
  onChange,
  label = "Trip color",
}: Props) {
  const selected = resolveAccentColor(value).toUpperCase();

  return (
    <View className="mb-4">
      <Text className="mb-2 font-sans-medium text-sm uppercase tracking-wide text-muted">
        {label}
      </Text>
      <Text className="mb-3 font-sans text-sm leading-5 text-muted">
        Colors buttons, tabs, and accents for this trip.
      </Text>
      <View className="flex-row flex-wrap gap-3">
        {TRIP_COLOR_PRESETS.map((preset) => {
          const hex = normalizeHex(preset.hex)!.toUpperCase();
          const active = selected === hex;
          return (
            <Pressable
              key={preset.id}
              onPress={() => onChange(hex)}
              accessibilityRole="button"
              accessibilityLabel={preset.label}
              className="items-center"
            >
              <View
                className={`h-11 w-11 rounded-full ${
                  active ? "border-2 border-ink" : "border border-line"
                }`}
                style={{ backgroundColor: hex }}
              />
              <Text
                className={`mt-1.5 font-sans text-xs ${
                  active ? "text-ink" : "text-muted"
                }`}
              >
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {selected === BRAND.accent.toUpperCase() ? (
        <Text className="mt-3 font-sans text-xs text-muted">
          Plum is the Travel Book default.
        </Text>
      ) : null}
    </View>
  );
}
