import { TextInput, View, Text, type TextInputProps } from "react-native";

type Props = TextInputProps & {
  label: string;
};

export function Field({ label, multiline, className, ...props }: Props) {
  return (
    <View className="mb-4 gap-2">
      <Text className="font-sans-medium text-sm text-muted">{label}</Text>
      <TextInput
        placeholderTextColor="#9A948C"
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
        className={`rounded-card border border-line bg-card px-4 py-3.5 font-sans text-base text-ink ${
          multiline ? "min-h-[96px]" : ""
        } ${className ?? ""}`}
        {...props}
      />
    </View>
  );
}
