import { Pressable, Text, View, type PressableProps } from "react-native";

type Props = PressableProps & {
  label: string;
  variant?: "primary" | "secondary" | "ghost";
};

export function Button({
  label,
  variant = "primary",
  disabled,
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
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      className={`rounded-card px-5 py-3.5 active:opacity-80 ${base} ${disabled ? "opacity-40" : ""}`}
      {...props}
    >
      <Text className={`text-center font-sans-medium text-base ${text}`}>
        {label}
      </Text>
    </Pressable>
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
    <View className="mb-4 gap-1">
      <Text className="font-display text-2xl text-ink">{title}</Text>
      {subtitle ? (
        <Text className="font-sans text-base leading-6 text-muted">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
