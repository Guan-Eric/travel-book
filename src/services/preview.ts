import { httpsCallable } from "firebase/functions";
import { getFirebaseFunctions, isFirebaseConfigured } from "@/lib/firebase";
import { normalizeHttpUrl } from "@/lib/links";

export type LinkPreview = {
  url: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
};

/** Fetches an iMessage-style preview for a booking/proposal link. */
export async function fetchLinkPreview(input: {
  tripId: string;
  link: string;
}): Promise<LinkPreview | null> {
  const safe = normalizeHttpUrl(input.link);
  if (!safe || !isFirebaseConfigured) return null;

  const callable = httpsCallable<
    { tripId: string; link: string },
    { preview: LinkPreview }
  >(getFirebaseFunctions(), "previewLink");
  const result = await callable({
    tripId: input.tripId,
    link: safe,
  });
  return result.data.preview ?? null;
}
