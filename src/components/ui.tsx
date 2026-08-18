import { Text, View, type PressableProps } from "react-native";
import { AnimatedPressable } from "@/components/AnimatedPressable";

type Props = Omit<PressableProps, "children" | "style"> & {
  label: string;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
};

export function Button({
  label,
  variant = "primary",
  disabled,
  className = "",
  ...props
}: Props) {
  const base =
    variant === "primary"
      ? "bg-accent"
      : variant === "secondary"
        ? "bg-accent-soft"
        : "bg-transparent";
  const text =
    variant === "primary"
      ? "text-white"
      : variant === "secondary"
        ? "text-accent"
        : "text-muted";

  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={disabled}
      className={`rounded-full px-6 py-[18px] ${base} ${disabled ? "opacity-40" : ""} ${className}`}
      {...props}
    >
      <Text className={`text-center font-sans-bold text-[16px] ${text}`}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

export function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View className="mb-6 gap-1">
      <Text className="font-sans-bold text-3xl tracking-tight text-ink">
        {title}
      </Text>
      {subtitle ? (
        <Text className="font-sans text-base leading-6 text-muted">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
