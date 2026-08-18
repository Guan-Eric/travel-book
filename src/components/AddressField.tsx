import { Text } from "react-native";
import { Field } from "@/components/Field";
import { openExternalUrl, openInMaps } from "@/lib/links";
import { AnimatedPressable } from "@/components/AnimatedPressable";

type Props = {
  label?: string;
  value: string;
  onChange: (address: string) => void;
  disabled?: boolean;
};

/**
 * Maps link or free-text address. Opens Maps / browser when tapped while
 * disabled (view mode helpers can wrap separately).
 */
export function AddressField({
  label = "Maps link or address",
  value,
  onChange,
  disabled,
}: Props) {
  return (
    <>
      <Field
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder="https://maps.google.com/… or street address"
        autoCapitalize="none"
        editable={!disabled}
      />
      {value.trim() ? (
        <AnimatedPressable
          onPress={() => {
            const trimmed = value.trim();
            if (/^https?:\/\//i.test(trimmed)) {
              openExternalUrl(trimmed);
            } else {
              openInMaps(trimmed);
            }
          }}
          className="-mt-2 mb-4 self-start"
        >
          <Text className="font-sans-medium text-sm text-accent">
            Open in Maps
          </Text>
        </AnimatedPressable>
      ) : null}
    </>
  );
}
