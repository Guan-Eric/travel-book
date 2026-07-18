import { Pressable, Text } from "react-native";
import { openInMaps } from "@/lib/links";

type Props = {
  address?: string | null;
  className?: string;
};

export function AddressLink({ address, className }: Props) {
  if (!address?.trim()) return null;
  return (
    <Pressable onPress={() => openInMaps(address)}>
      <Text
        className={
          className ?? "mt-1 font-sans text-base text-accent underline"
        }
      >
        {address}
      </Text>
    </Pressable>
  );
}
