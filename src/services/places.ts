import { httpsCallable } from "firebase/functions";
import { getFirebaseFunctions, isFirebaseConfigured } from "@/lib/firebase";
import { extractAddressFromMapsLink } from "@/lib/links";

export type PlaceSuggestion = {
  placeId: string;
  name: string;
  address: string;
};

export type FetchAddressInput = {
  tripId: string;
  link: string;
  titleHint?: string | null;
  cityHint?: string | null;
};

/**
 * Resolves address suggestions for a pasted link. Full Google/Apple Maps
 * URLs are parsed locally; everything else (short links, booking pages)
 * goes through the resolveAddressFromLink Cloud Function + Places API.
 */
export async function fetchAddressFromLink(
  input: FetchAddressInput
): Promise<PlaceSuggestion[]> {
  const local = extractAddressFromMapsLink(input.link);
  if (local) {
    return [{ placeId: "maps-link", name: local, address: local }];
  }
  if (!isFirebaseConfigured) return [];

  const callable = httpsCallable<
    FetchAddressInput,
    { places: PlaceSuggestion[] }
  >(getFirebaseFunctions(), "resolveAddressFromLink");
  const result = await callable(input);
  return result.data.places ?? [];
}
