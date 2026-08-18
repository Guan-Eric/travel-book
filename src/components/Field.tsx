import { TextInput, View, Text, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
  variant?: "underline" | "box";
};

export function Field({
  label,
  multiline,
  className,
  variant = "underline",
  ...props
}: Props) {
  const inputClass =
    variant === "box"
      ? "rounded-card border border-line bg-card px-4 py-3.5"
      : "border-b border-line bg-transparent px-0 py-3";

  return (
    <View className="mb-5 gap-1.5">
      <Text className="font-sans-medium text-sm text-muted">{label}</Text>
      <TextInput
        placeholderTextColor="#9A948C"
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        className={`${inputClass} font-sans text-base text-ink ${
          multiline ? "min-h-[96px]" : ""
        } ${className ?? ""}`}
        {...props}
      />
    </View>
  );
}
