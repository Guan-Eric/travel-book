---
name: Agenda Details and Filters
overview: Expand agenda items into editable, shareable activity details; add timestamps, attachments, maps and Places-based address suggestions; and add category filtering/sorting to proposals and bookings. Existing data remains compatible, and timed agenda entries continue sorting ascending with untimed entries last.
todos:
  - id: models-primitives
    content: Extend models and add shared timestamp, category, link, and map primitives
    status: completed
  - id: comment-timestamps
    content: Render date/time on proposal, booking, and expense comments
    status: completed
  - id: agenda-details
    content: Add editable agenda activity details and stable automatic time ordering
    status: completed
  - id: shared-attachments
    content: Generalize Firebase attachments for proposals, bookings, and agenda activities
    status: completed
  - id: places-maps
    content: Add map links and secure Google Places address suggestions
    status: completed
  - id: list-filters
    content: Add proposal filters/sorts and booking category filters
    status: completed
  - id: verify-deploy
    content: Test, build, deploy backend changes, and smoke-test member access
    status: completed
isProject: false
---

# Agenda Details, Attachments, and Filters

## 1. Extend shared models and UI primitives
- Update [`src/types/models.ts`](src/types/models.ts) with a reusable `Attachment` model, proposal `address`, booking `startTime`/`endTime` and attachments, and agenda-block details (`address`, `link`, attachments, timestamps).
- Preserve compatibility with existing `photoUri`, `noteImageUris`, and agenda documents by defaulting missing arrays/fields.
- Add reusable category chips, timestamp formatting, validated external-link helpers, and map actions under [`src/components`](src/components) and [`src/lib`](src/lib).

## 2. Show comment timestamps consistently
- Build one comment renderer that displays author plus localized date/time from the existing `createdAt` value.
- Replace duplicated comment markup in proposal, booking, and expense screens: [`app/trip/[tripId]/proposals/[proposalId].tsx`](app/trip/[tripId]/proposals/[proposalId].tsx), [`app/trip/[tripId]/bookings/[bookingId].tsx`](app/trip/[tripId]/bookings/[bookingId].tsx), and [`app/trip/[tripId]/expenses.tsx`](app/trip/[tripId]/expenses.tsx).

## 3. Add editable agenda activity details
- Add transactional `get/update/delete` block operations in [`src/services/agenda.ts`](src/services/agenda.ts) so editing one embedded activity does not overwrite unrelated blocks.
- Add an Agenda-stack activity detail route for manual activities with title, date/time, notes, address, link, attachments, edit, and delete. Generated booking activities continue opening booking details within the Agenda stack.
- Make every row in [`app/trip/[tripId]/agenda/index.tsx`](app/trip/[tripId]/agenda/index.tsx) actionable.
- Keep `sortBlocksByTime`: ascending `HH:mm`, then untimed entries using stable creation/order. Add booking start/end times so generated itinerary entries participate correctly.

## 4. Generalize shared attachments
- Install the Expo SDK 57-compatible `expo-document-picker` and replace proposal-only image upload code with a shared attachment picker/uploader supporting images and PDFs (screenshots and tickets), with file name/type/size metadata and limits.
- Store files under `trips/{tripId}/attachments/...`; extend [`storage.rules`](storage.rules) so only trip members can read/upload, with MIME and size restrictions, and deploy to `travel-book-dev`.
- Add attachment galleries to proposal, booking, and manual agenda details. Carry proposal address/attachments into a booking when it is confirmed, so the generated agenda activity exposes the same information.

## 5. Add addresses, maps, and Places suggestions
- Make addresses actionable everywhere: Apple Maps on iOS and Google Maps on Android, with a provider choice where useful; use encoded HTTPS map URLs and validate arbitrary external links before opening.
- Add an authenticated callable function in [`functions/src/index.ts`](functions/src/index.ts) that checks trip membership and calls Google Places Text Search using a server-side secret. It will use proposal/activity title, trip city, and supported map-link data; it will not scrape arbitrary websites.
- In proposal, booking, and manual agenda forms, auto-fill only a high-confidence result; otherwise show candidates for confirmation to avoid silently saving a wrong address.
- Enable Places API, configure a restricted server API key/Functions secret, apply a quota/budget alert, then deploy the callable function.

## 6. Add proposal and booking list controls
- In [`app/trip/[tripId]/proposals/index.tsx`](app/trip/[tripId]/proposals/index.tsx), add All/Hotel/Flight/Activity/Food filters and sort options for Newest and Most supported. “Most supported” is `Love + Up`, descending, with newest as the tie-breaker.
- In [`app/trip/[tripId]/bookings/index.tsx`](app/trip/[tripId]/bookings/index.tsx), add the same category filters without a sort selector.
- Keep filtering/sorting client-side because each trip already loads its complete subcollection and expected lists are small.

## 7. Verify and deploy
- Add focused tests for agenda ordering, support-score sorting, attachment validation, map URL creation, and Places result normalization.
- Run TypeScript, lint diagnostics, Functions build, and iOS/Android Expo exports.
- Deploy updated Firestore/Storage rules and Functions explicitly to `travel-book-dev`, then smoke-test comments, activity edits, shared files, maps, address suggestions, and filters with two trip-member accounts.