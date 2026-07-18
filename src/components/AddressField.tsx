import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { Field } from "@/components/Field";
import { openInMaps } from "@/lib/links";
import {
  fetchAddressFromLink,
  type PlaceSuggestion,
} from "@/services/places";

type Props = {
  label?: string;
  value: string;
  onChange: (address: string) => void;
  tripId?: string;
  /** Link pasted elsewhere in the form; enables "Fetch address from link". */
  link?: string;
  queryHint?: string;
  cityHint?: string;
  disabled?: boolean;
};

export function AddressField({
  label = "Address / place",
  value,
  onChange,
  tripId,
  link,
  queryHint,
  cityHint,
  disabled,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);

  const canFetch = Boolean(tripId && link?.trim());

  const fetchFromLink = async () => {
    if (!tripId || !link?.trim() || loading) return;
    setLoading(true);
    setSuggestions([]);
    try {
      const places = await fetchAddressFromLink({
        tripId,
        link: link.trim(),
        titleHint: queryHint || null,
        cityHint: cityHint || null,
      });
      if (places.length === 0) {
        Alert.alert(
          "No address found",
          "Could not resolve an address from that link. You can type it manually."
        );
      } else if (places.length === 1) {
        onChange(places[0].address);
      } else {
        setSuggestions(places);
      }
    } catch (error) {
      const message =
        error instanceof Error &&
        /not configured/i.test(error.message)
          ? "Address lookup is not set up yet. Enter the address manually."
          : "Address lookup failed. Try again or type it manually.";
      Alert.alert("Could not fetch address", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Field
        label={label}
        value={value}
        onChangeText={(text) => {
          onChange(text);
          if (suggestions.length) setSuggestions([]);
        }}
        placeholder="123 Main St or place name"
        editable={!disabled}
      />
      {suggestions.length > 0 ? (
        <View className="mb-4 rounded-card border border-slate-200 bg-white">
          {suggestions.map((place, index) => (
            <Pressable
              key={place.placeId}
              onPress={() => {
                onChange(place.address);
                setSuggestions([]);
              }}
              className={`px-4 py-3 ${
                index < suggestions.length - 1
                  ? "border-b border-slate-100"
                  : ""
              }`}
            >
              <Text className="font-sans-medium text-sm text-ink">
                {place.name}
              </Text>
              <Text className="font-sans text-xs text-ink-soft">
                {place.address}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {canFetch || value.trim() ? (
        <View className="mb-4 flex-row gap-3">
          {canFetch ? (
            <Pressable
              onPress={fetchFromLink}
              disabled={loading || disabled}
              className="flex-1 items-center rounded-card bg-accent-soft py-3"
            >
              {loading ? (
                <ActivityIndicator size="small" />
              ) : (
                <Text className="font-sans-medium text-sm text-accent">
                  Fetch address from link
                </Text>
              )}
            </Pressable>
          ) : null}
          {value.trim() ? (
            <Pressable
              onPress={() => openInMaps(value)}
              className="flex-1 items-center rounded-card bg-accent-soft py-3"
            >
              <Text className="font-sans-medium text-sm text-accent">
                Open in {Platform.OS === "ios" ? "Apple Maps" : "Google Maps"}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
