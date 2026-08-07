import { HttpsError, onCall } from "firebase-functions/v2/https";
import { defineString } from "firebase-functions/params";
import {
  assertTripMember,
  cleanPageUrl,
  parseHttpUrl,
  stripWww,
} from "./http";

const googlePlacesApiKey = defineString("GOOGLE_PLACES_API_KEY", {
  default: "",
  description: "Google Places API (New) key, server-restricted",
});

type ResolveRequest = {
  tripId?: string;
  link?: string;
  titleHint?: string | null;
  cityHint?: string | null;
};

type PlaceSuggestion = {
  placeId: string;
  name: string;
  address: string;
};

/** Hosts allowed as short-link redirect sources. */
const SHORT_LINK_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "g.co"]);

function isGoogleMapsHost(host: string): boolean {
  const h = stripWww(host);
  return h === "google.com" || h.endsWith(".google.com");
}

function isAppleMapsHost(host: string): boolean {
  return stripWww(host) === "maps.apple.com";
}

/** Pull a human query out of a full Google/Apple Maps URL. */
function extractQueryFromMapsUrl(url: URL): string | null {
  const param =
    url.searchParams.get("q") ||
    url.searchParams.get("query") ||
    url.searchParams.get("destination") ||
    url.searchParams.get("daddr");
  if (param?.trim()) return param.trim();

  const place = url.pathname.match(/\/maps\/place\/([^/]+)/);
  if (place?.[1]) {
    return decodeURIComponent(place[1].replace(/\+/g, " ")).trim() || null;
  }
  const search = url.pathname.match(/\/maps\/search\/([^/]+)/);
  if (search?.[1]) {
    return decodeURIComponent(search[1].replace(/\+/g, " ")).trim() || null;
  }
  return null;
}

/**
 * Follow a Google short link (maps.app.goo.gl etc.) hop by hop, only through
 * allowlisted hosts, until a full Google Maps URL appears.
 */
async function resolveShortLink(start: URL): Promise<URL | null> {
  let current = start;
  for (let hop = 0; hop < 4; hop += 1) {
    if (isGoogleMapsHost(current.hostname) || isAppleMapsHost(current.hostname)) {
      return current;
    }
    if (!SHORT_LINK_HOSTS.has(stripWww(current.hostname))) return null;

    const response = await fetch(current.toString(), {
      method: "GET",
      redirect: "manual",
    });
    const location = response.headers.get("location");
    if (!location) return null;
    const next = new URL(location, current);
    if (next.protocol !== "https:" && next.protocol !== "http:") return null;
    current = next;
  }
  return null;
}

/**
 * Strip page extensions and a trailing locale segment (.fr, .en-gb, .pt-br)
 * from a hotel URL slug, e.g. bacalhoeiros-125.fr.html -> bacalhoeiros-125.
 */
function stripLocaleAndExt(slug: string): string {
  let value = slug.replace(/\.(html?|php|aspx?)$/i, "");
  value = value.replace(/\.[a-z]{2}(-[a-z]{2})?$/i, "");
  return value;
}

function slugToQuery(slug: string): string | null {
  const cleaned = stripLocaleAndExt(decodeURIComponent(slug))
    .replace(/[-_+]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length >= 3 ? cleaned : null;
}

/**
 * Host-aware hotel/booking URL slug extraction. Never scrapes page content —
 * Booking.com and similar sites block server-side fetches.
 */
function queryFromHotelUrl(url: URL): string | null {
  const host = stripWww(url.hostname);
  const segments = url.pathname
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length === 0) return null;

  if (host === "booking.com" || host.endsWith(".booking.com")) {
    // /hotel/<cc>/<slug>.<locale>.html
    const hotelIdx = segments.indexOf("hotel");
    if (hotelIdx >= 0 && segments[hotelIdx + 2]) {
      return slugToQuery(segments[hotelIdx + 2]);
    }
    return slugToQuery(segments[segments.length - 1]);
  }

  if (
    host === "hotels.com" ||
    host.endsWith(".hotels.com") ||
    host === "expedia.com" ||
    host.endsWith(".expedia.com") ||
    host === "tripadvisor.com" ||
    host.endsWith(".tripadvisor.com")
  ) {
    return slugToQuery(segments[segments.length - 1]);
  }

  return null;
}

/** Turn a non-maps URL's last path segment into a readable search phrase. */
function queryFromGenericUrl(url: URL): string | null {
  const segments = url.pathname
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);
  const last = segments[segments.length - 1];
  if (!last) return null;
  return slugToQuery(last);
}

async function searchPlaces(
  query: string,
  apiKey: string
): Promise<PlaceSuggestion[]> {
  const response = await fetch(
    "https://places.googleapis.com/v1/places:searchText",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress",
      },
      body: JSON.stringify({
        // Maps-style URL paste can be longer than a name; keep under API limits.
        textQuery: query.slice(0, 512),
        maxResultCount: 5,
      }),
    }
  );
  if (!response.ok) {
    const body = (await response.text()).slice(0, 300);
    throw new HttpsError(
      "internal",
      `Places API error ${response.status}: ${body}`
    );
  }
  const payload = (await response.json()) as {
    places?: Array<{
      id?: string;
      displayName?: { text?: string };
      formattedAddress?: string;
    }>;
  };
  return (payload.places ?? [])
    .map((place) => ({
      placeId: place.id || place.formattedAddress || "",
      name: place.displayName?.text || "Place",
      address: place.formattedAddress || "",
    }))
    .filter((place) => place.placeId && place.address);
}

function withCity(query: string, cityHint?: string | null): string {
  const city = cityHint?.trim();
  return city ? `${query} ${city}` : query;
}

/**
 * Resolves an address from a pasted link for a trip member.
 *
 * Strategy (closest public equivalent to pasting a Booking.com link into
 * Google Maps):
 * 1. Maps URLs — extract query / place path locally
 * 2. Booking/hotel/other links — Text Search the cleaned page URL first
 * 3. Fall back to title hint, then URL slug
 *
 * Never scrapes page HTML (Booking.com blocks server fetches).
 */
export const resolveAddressFromLink = onCall(
  { timeoutSeconds: 25 },
  async (request) => {
    if (!request.auth?.uid) {
      throw new HttpsError("unauthenticated", "Sign in to look up addresses.");
    }

    const data = request.data as ResolveRequest;
    const tripId = data.tripId?.trim();
    const rawLink = data.link?.trim();
    if (!tripId || !rawLink) {
      throw new HttpsError("invalid-argument", "tripId and link are required.");
    }

    await assertTripMember(tripId, request.auth.uid);

    const apiKey = googlePlacesApiKey.value();
    if (!apiKey) {
      throw new HttpsError(
        "failed-precondition",
        "Places lookup is not configured yet."
      );
    }

    let url = parseHttpUrl(rawLink);

    if (isGoogleMapsHost(url.hostname) || isAppleMapsHost(url.hostname)) {
      const query = extractQueryFromMapsUrl(url);
      if (!query) return { places: [] as PlaceSuggestion[] };
      return {
        places: await searchPlaces(withCity(query, data.cityHint), apiKey),
      };
    }

    if (SHORT_LINK_HOSTS.has(stripWww(url.hostname))) {
      const resolved = await resolveShortLink(url);
      if (resolved) {
        const query = extractQueryFromMapsUrl(resolved);
        if (query) {
          return {
            places: await searchPlaces(
              withCity(query, data.cityHint),
              apiKey
            ),
          };
        }
        url = resolved;
      }
    }

    // 1) Maps-style: search Places with the cleaned booking URL itself.
    const pageUrl = cleanPageUrl(url);
    let places = await searchPlaces(
      withCity(pageUrl, data.cityHint),
      apiKey
    );
    if (places.length) return { places };

    // 2) Title hint (user typed hotel name).
    const titleHint = data.titleHint?.trim();
    if (titleHint) {
      places = await searchPlaces(withCity(titleHint, data.cityHint), apiKey);
      if (places.length) return { places };
    }

    // 3) Hotel / generic slug from the path.
    const slugQuery =
      queryFromHotelUrl(url) || queryFromGenericUrl(url);
    if (slugQuery) {
      places = await searchPlaces(
        withCity(slugQuery, data.cityHint),
        apiKey
      );
    }
    return { places };
  }
);
