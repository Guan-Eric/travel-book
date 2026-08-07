import { ScrollView, Text } from "react-native";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import {
  CATEGORY_FILTERS,
  type CategoryFilter,
} from "@/lib/filters";

type Props = {
  value: CategoryFilter;
  onChange: (value: CategoryFilter) => void;
};

export function CategoryChips({ value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-4"
      contentContainerClassName="gap-2"
    >
      {CATEGORY_FILTERS.map((option) => {
        const active = option.value === value;
        return (
          <AnimatedPressable
            key={option.value}
            onPress={() => onChange(option.value)}
            scaleTo={0.94}
            className={`rounded-full px-3.5 py-2 ${
              active ? "bg-accent" : "bg-accent-soft"
            }`}
          >
            <Text
              className={`font-sans-medium text-sm ${
                active ? "text-white" : "text-accent"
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
