import { HttpsError, onCall } from "firebase-functions/v2/https";
import { defineString } from "firebase-functions/params";
import {
  assertTripMember,
  cleanPageUrl,
  parseHttpUrl,
  stripWww,
} from "./http";

const linkpreviewApiKey = defineString("LINKPREVIEW_API_KEY", {
  default: "",
  description: "LinkPreview.net API key (X-Linkpreview-Api-Key header)",
});

type PreviewRequest = {
  tripId?: string;
  link?: string;
};

export type LinkPreview = {
  url: string;
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
};

function siteLabel(url: URL): string {
  const host = stripWww(url.hostname);
  const first = host.split(".")[0] || host;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

function fallbackPreview(url: URL): LinkPreview {
  return {
    url: cleanPageUrl(url),
    title: null,
    description: null,
    imageUrl: null,
    siteName: siteLabel(url),
  };
}

/**
 * iMessage-style link unfurl via LinkPreview.net.
 * @see https://docs.linkpreview.net/
 */
export const previewLink = onCall({ timeoutSeconds: 20 }, async (request) => {
  if (!request.auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in to preview links.");
  }

  const data = request.data as PreviewRequest;
  const tripId = data.tripId?.trim();
  const rawLink = data.link?.trim();
  if (!tripId || !rawLink) {
    throw new HttpsError("invalid-argument", "tripId and link are required.");
  }

  await assertTripMember(tripId, request.auth.uid);
  const url = parseHttpUrl(rawLink);
  const pageUrl = cleanPageUrl(url);

  const apiKey = linkpreviewApiKey.value();
  if (!apiKey) {
    return { preview: fallbackPreview(url) };
  }

  try {
    const response = await fetch("https://api.linkpreview.net", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Linkpreview-Api-Key": apiKey,
      },
      body: JSON.stringify({ q: pageUrl }),
    });
    if (!response.ok) {
      return { preview: fallbackPreview(url) };
    }
    const payload = (await response.json()) as {
      title?: string;
      description?: string;
      image?: string;
      url?: string;
      site_name?: string;
      error?: number;
    };
    if (payload.error) {
      return { preview: fallbackPreview(url) };
    }
    return {
      preview: {
        url: payload.url?.trim() || pageUrl,
        title: payload.title?.trim() || null,
        description: payload.description?.trim() || null,
        imageUrl: payload.image?.trim() || null,
        siteName: payload.site_name?.trim() || siteLabel(url),
      } satisfies LinkPreview,
    };
  } catch {
    return { preview: fallbackPreview(url) };
  }
});
