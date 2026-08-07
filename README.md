# Travel Book

Collaborative travel planning & budgeting — Phase 1 MVP.

## Auth & onboarding

1. **Welcome** → Create account or Sign in (email/password)
2. **Onboarding** → 3 product tips + confirm display name
3. **Home** → trips list (sign out available)

User profiles live in Firestore `users/{uid}` (`onboardingCompleted`, `displayName`, `email`).

## Firebase

- **Project:** `travel-book-dev` (display name: Travel Book)
- **Web app:** Travel Book
- Copy [`.env.example`](.env.example) if you need to recreate keys from the console

Deploy rules + functions:

```bash
cd functions && npm install && npm run build && cd ..
npx -y firebase-tools@latest deploy --only firestore:rules,storage,functions --project travel-book-dev
```

## Attachments

Proposals, bookings, and agenda activities support shared image/PDF attachments in Firebase Storage under `trips/{tripId}/attachments/`.

## Maps & address lookup

Addresses open in Apple Maps on iOS or Google Maps on Android and web.

"Fetch address from link" resolves an address from a pasted link via the
`resolveAddressFromLink` Cloud Function, using the same idea as pasting a
booking URL into Google Maps:

1. Text Search the cleaned page URL (tracking params stripped)
2. Fall back to the typed title
3. Fall back to the hotel URL slug (Booking.com, Hotels.com, etc.)

Full/short Google Maps links are still parsed locally when possible.

Link previews use [LinkPreview.net](https://docs.linkpreview.net/) via the
`previewLink` Cloud Function. Put your key in `functions/.env.travel-book-dev`
as `LINKPREVIEW_API_KEY=...` (never expose it in the Expo client), then redeploy
functions. Sites that fail return a domain fallback card.

To enable Places address lookup (optional):

1. Enable the API: <https://console.cloud.google.com/apis/library/places.googleapis.com?project=travel-book-dev>
2. Create an API key with **Application restrictions: None** and **API restrictions: Places API (New)**
3. Put it in `functions/.env.travel-book-dev` as `GOOGLE_PLACES_API_KEY=...`
4. Redeploy: `npx -y firebase-tools@latest deploy --only functions --project travel-book-dev`

See [Constitution.md](Constitution.md) §9 for the roadmap.
