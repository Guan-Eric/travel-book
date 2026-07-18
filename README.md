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

"Fetch address from link" resolves an address from a pasted link (full or short
Google Maps links, or booking/restaurant pages via the title) using the
`resolveAddressFromLink` Cloud Function and the Places API (New). To enable it:

1. Enable the API: <https://console.cloud.google.com/apis/library/places.googleapis.com?project=travel-book-dev>
2. Create an API key: <https://console.cloud.google.com/apis/credentials?project=travel-book-dev>
   (restrict it to the Places API (New))
3. Put it in `functions/.env.travel-book-dev` as `GOOGLE_PLACES_API_KEY=...`
4. Redeploy: `npx -y firebase-tools@latest deploy --only functions --project travel-book-dev`

Without a key, the app still parses full Google/Apple Maps URLs locally and
falls back to manual entry.

See [Constitution.md](Constitution.md) §9 for the roadmap.
