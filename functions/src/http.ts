import { getFirestore } from "firebase-admin/firestore";
import { HttpsError } from "firebase-functions/v2/https";

export function stripWww(host: string): string {
  return host.replace(/^www\./, "").toLowerCase();
}

/** Drop tracking query/hash so Places/preview see a stable page URL. */
export function cleanPageUrl(url: URL): string {
  const cleaned = new URL(url.toString());
  cleaned.search = "";
  cleaned.hash = "";
  return cleaned.toString();
}

export function parseHttpUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new HttpsError("invalid-argument", "That is not a valid link.");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new HttpsError("invalid-argument", "Only web links are supported.");
  }
  return url;
}

export async function assertTripMember(
  tripId: string,
  uid: string
): Promise<void> {
  const tripSnap = await getFirestore().collection("trips").doc(tripId).get();
  if (!tripSnap.exists) {
    throw new HttpsError("not-found", "Trip not found.");
  }
  const memberIds =
    (tripSnap.data()?.memberIds as string[] | undefined) ?? [];
  if (!memberIds.includes(uid)) {
    throw new HttpsError(
      "permission-denied",
      "Only trip members can look up this trip."
    );
  }
}
