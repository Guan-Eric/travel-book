import { Alert, Linking, Platform } from "react-native";

export function normalizeHttpUrl(value?: string | null): string | null {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function mapsSearchUrl(address: string): string {
  const query = encodeURIComponent(address.trim());
  if (Platform.OS === "ios") {
    return `https://maps.apple.com/?q=${query}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export async function openExternalUrl(url: string): Promise<void> {
  const safe = normalizeHttpUrl(url);
  if (!safe) {
    Alert.alert("Invalid link", "That does not look like a valid web URL.");
    return;
  }
  try {
    await Linking.openURL(safe);
  } catch {
    Alert.alert("Could not open link", "Try again or copy the URL manually.");
  }
}

export async function openInMaps(address?: string | null): Promise<void> {
  if (!address?.trim()) return;
  await openExternalUrl(mapsSearchUrl(address));
}

/** Extract a query address from known Apple/Google Maps URLs. */
export function extractAddressFromMapsLink(
  link?: string | null
): string | null {
  const safe = normalizeHttpUrl(link);
  if (!safe) return null;
  try {
    const url = new URL(safe);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (
      host === "maps.apple.com" ||
      host === "maps.google.com" ||
      host === "google.com" ||
      host.endsWith(".google.com")
    ) {
      const q =
        url.searchParams.get("q") ||
        url.searchParams.get("query") ||
        url.searchParams.get("daddr") ||
        url.searchParams.get("destination");
      if (q?.trim()) return decodeURIComponent(q.trim());
    }
  } catch {
    return null;
  }
  return null;
}
