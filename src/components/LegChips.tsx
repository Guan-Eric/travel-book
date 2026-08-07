import { ScrollView, Text } from "react-native";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { sortLegsByDate } from "@/hooks/useTripMode";
import type { LegFilter } from "@/lib/filters";
import type { TripLeg } from "@/types/models";

type Props = {
  legs: TripLeg[];
  value: LegFilter;
  onChange: (value: LegFilter) => void;
};

export function LegChips({ legs, value, onChange }: Props) {
  if (legs.length === 0) return null;

  const sorted = sortLegsByDate(legs);
  const options: { value: LegFilter; label: string }[] = [
    { value: "all", label: "All" },
    ...sorted.map((leg) => ({ value: leg.id, label: leg.city })),
  ];

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-4"
      contentContainerClassName="gap-2"
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <AnimatedPressable
            key={option.value}
            onPress={() => onChange(option.value)}
            scaleTo={0.94}
            className={`rounded-full px-3.5 py-2 ${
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
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}
