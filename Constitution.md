# Product Constitution — Travel Book
*A collaborative travel planning & budgeting app*

> Working title until App Store name is locked. Suggestions to explore later: Waypoint, Journeys, TripFold, Fareway, Voyageur.

---

## 1. Vision

**One sentence:** The trip planning app for groups who want the beauty of a mood board, the clarity of a budget spreadsheet, and the fairness of Splitwise — without switching between four apps and a group chat.

**The problem:** Group trips today are fragmented across a group chat (decisions), a spreadsheet (money), a Google Doc (itinerary), and Splitwise (settling up afterward). Nobody owns the full picture, and by the time the trip happens half the group has lost track of what was actually decided.

**The wedge:** Most travel apps are either solo-itinerary tools (TripIt) or solo-expense tools (Splitwise). Almost none combine *group decision-making* (voting on hotels/activities) with *group budgeting* in one aesthetic, low-friction surface. That combination is your differentiation — protect it over feature creep.

---

## 2. Core Principles (non-negotiable)

1. **Clean and modern over corporate.** This should feel like a premium, editorial travel journal, not a fintech dashboard — think Airbnb or Arc browser more than a banking app. Generous whitespace, restrained color, sharp typography, photography-forward (you're a photographer — lean into this: let users set a cover photo per trip/city, use real imagery over icons where possible, and let photos breathe full-bleed rather than cropped into small thumbnails).
2. **Two phases, two moods.** Planning phase = open, exploratory, voting/discussion-driven. Travel phase = quiet and functional, "what do I need right now" (check-in times, today's agenda, running balance). Both stay within the same clean visual language — the shift is in density and pacing, not in style (no jarring theme switch).
3. **Money is sacred.** Group financial data (who owes whom) must be unambiguous, always-correct, and auditable. This is the one place "aesthetic" yields to "trustworthy." Never let a sync bug create a wrong balance — silent inconsistency here kills trust in the whole app.
4. **Decisions before bookings.** The voting/comments layer isn't a nice-to-have bolt-on — it's the mechanism that produces the itinerary and the budget. Treat "propose → discuss → vote → confirm" as the backbone data flow, not a side feature.
5. **One trip should feel free to try, painful to abandon.** The first trip must showcase the full multiuser magic (voting + splitting) so the value is obvious before any paywall.

---

## 3. Design Language

Concrete starting point for the NativeWind theme — treat as a draft to react to, not gospel.

**Typography**
- One serif or high-contrast display font for trip names / city headers (editorial feel), one clean sans (Inter, or SF Pro since it's native) for everything functional — amounts, labels, buttons
- Generous line-height and letter-spacing on headers; tight and legible on data-dense screens (expense lists)

**Color**
- Neutral base: near-white background (light mode first — travel apps read better in daylight/outdoors than dark mode does), warm-gray or off-white cards, not pure white-on-white
- One accent color, used sparingly (CTAs, active vote state, balances owed) — avoid multiple loud accents competing with trip photography
- Money-negative/positive states: understated, not alarm-red/green — e.g. muted terracotta vs muted sage, so the "money is sacred" principle (§2.3) reads as calm and trustworthy rather than anxious

**Layout**
- Photography is the hero: full-bleed cover images on trip/city cards, text overlaid with a subtle gradient scrim rather than boxed on top
- Cards with soft shadows/borders instead of heavy dividers; let whitespace do the separating
- Consistent corner radius system (e.g. 12/16/24px steps) — this one small consistency reads as "modern" faster than almost anything else

**Motion**
- Subtle, physics-based transitions (spring, not linear) for card expand/collapse and vote interactions — reuse your FadeSlideIn/AnimatedCounter component pattern from Ascend where it fits (e.g. AnimatedCounter for the running balance)

---

## 4. Who this is for

Primary user: someone in their 20s–40s organizing a multi-person trip (friend group, couple, family) who is more organized than their group and gets stuck being the "trip parent" — manually chasing people for money and opinions. You are building the tool that *replaces that person's mental load*, not just a pretty itinerary viewer.

---

## 5. Core Feature Set

### Planning Phase
- **Trip creation** — name, dates (or flexible/TBD), cover photo, cities/legs
- **Invite & multiuser** — shareable link/code, roles (owner, editor, viewer)
- **Proposals & voting** — anyone can propose a hotel, flight, activity, or restaurant; group votes 👍/👎/❤️ + threaded comments; attach link/price/photo to each proposal
- **Bookings** — once voted, a proposal converts into a confirmed booking
  - Hotel: paste link or address → auto-fetch address/geocode → deep-link to Apple/Google Maps → store check-in/check-out times
  - Flights/trains/buses/boats: manual entry first (number, times, cost); auto-parse from confirmation email/screenshot is a strong v2 feature, not v1
- **Approximate agenda** — day-by-day loose schedule, drag-and-drop blocks (not minute-precise; think "Day 3: morning museum, afternoon free, dinner 7pm")
- **Budget** — per-category running totals (flights/lodging/activities/food/other), estimated vs actual

### Travel Phase (auto-switches on trip start date, or manual toggle)
- **Today view** — collapses everything to "what's happening today + what do I owe"
- **Check-in details surfaced** — address, confirmation numbers, one-tap to Maps
- **Live expense entry** — add an expense on the spot, split instantly
- **Running balance / settle-up** — Splitwise-style simplified debts ("Alex owes Sam $42")

### Cross-cutting
- **Expense splitting** — equal, custom %, or itemized; multi-currency with daily FX snapshot
- **Comments everywhere** — every proposal, booking, and expense has a comment thread
- **Photo memories** — let travel-phase photos attach to the trip (you already shoot RAW+JPEG — even a simple "trip album" reinforces the aesthetic-first identity)

---

## 6. Monetization Strategy

Given multiuser sharing, subscriptions need care — **who pays when 6 people share one trip?** Recommended model:

**Tier 1 — Free**
- First trip fully free, full feature set, unlimited group size → this is your hook and your best marketing (people invite their whole group, group sees the product, some convert)

**Tier 2 — Paid** (owner of the trip pays; other members join free)
- **Subscription** (weekly + annual, matching your existing RevenueCat pattern) — unlimited trips, priority sync, export itinerary as PDF, custom themes
- **Pay-per-trip** — one-time unlock for a single additional trip, for the low-frequency traveler who won't subscribe
- Offer both at paywall; let the user self-select (frequent travelers subscribe, occasional ones pay once) — this is a proven pattern for spend-driven utility apps

**Tier 3 — Affiliate revenue (stacks on top of either tier, doesn't require payment)**
- Hotel/flight links → affiliate programs (Booking.com, Expedia, Skyscanner all have affiliate APIs)
- This is your best "ads without feeling like ads" — a hotel proposal card can show "Book via [link]" using your affiliate tag. Fits the product naturally since users are already pasting these links.

**Avoid banner/interstitial ads** — they clash directly with Principle #1 (cozy) and #3 (money trust). If you ever add ads, keep them to a non-intrusive sponsored-suggestion card at most (e.g., a suggested activity in a destination), not display ads.

---

## 7. Tech Stack (consistent with your existing apps)

- **App:** React Native + Expo
- **Styling:** NativeWind
- **Backend/sync:** Firebase — Firestore is the right call here (not Realtime DB) because trip/expense data is naturally document-structured and Firestore's offline persistence + multi-device sync is exactly what group travel needs (spotty airport/hotel wifi)
- **Auth:** Firebase anonymous-to-email linking, matching your Ascend/One Goal pattern — let people start a trip before forcing signup
- **Monetization:** RevenueCat, weekly + annual packages, single "Pro" entitlement gating trip #2+
- **Maps:** Apple MapKit / Google Maps deep links (no need to embed a full map SDK initially — just launch the native app)
- **Geocoding:** Google Places API or Apple's MapKit geocoding for the "paste hotel name → get address" feature

---

## 8. Data Model Sketch

```
Trip
 ├─ members[] (uid, role)
 ├─ status: planning | traveling | past
 ├─ legs[] (city, dates)
 ├─ proposals[] (type: hotel|flight|activity|food, votes[], comments[])
 ├─ bookings[] (confirmed proposals, address, times, confirmation#)
 ├─ agenda[] (day, blocks[])
 ├─ expenses[] (payer, amount, splitType, splitDetails[], category)
 └─ balances (computed: simplified debts between members)
```

Keep `balances` as a derived/cached field recomputed via Cloud Function on expense write — never trust client-side balance math for a shared ledger.

---

## 9. Phased Roadmap

Ship in order. Do not skip Phase 1 data/money correctness to chase later-phase growth features.

**Dependency order:** Phase 1 (foundation) → Phase 2 (paywall + travel) → Phase 3 (growth) → Phase 4 (polish).

### Cross-phase constraints

- Protect the wedge: group decision-making + group budgeting over solo-itinerary creep (§1, §10)
- Money correctness beats aesthetic whenever they conflict (§2.3)
- First trip is always full-featured and free (§2.5, §6)
- Stay out of: booking engine, public social network, solo-first features (§10)

---

### Phase 1 — MVP (Planning Loop)

**Goal:** Prove that propose → discuss → vote → confirm, plus shared expenses, feels good for a real group trip.

**Success criteria:** One friend group runs a full planning cycle end-to-end with offline-capable sync; balances stay correct after concurrent expense edits.

**In scope**
- **Scaffold:** Expo + React Native + NativeWind theme per §3; Firebase Auth (anonymous → email linking); Firestore with offline persistence; basic navigation shell
- **Trip creation:** name, dates or TBD, cover photo, city/leg list; trip status `planning`
- **Invite & roles:** shareable link/code; roles `owner | editor | viewer`
- **Proposals & voting:** types hotel / flight / activity / food; 👍/👎/❤️; threaded comments; attach link, price, photo
- **Bookings:** convert a voted proposal into a confirmed booking; hotel via paste link/address + manual check-in/out; transit via manual number/times/cost (no email/screenshot parse)
- **Agenda:** day-by-day loose blocks (not minute-precise); reorder within a day
- **Expenses:** add expense; equal / custom % / itemized split; categories flights / lodging / activities / food / other; estimated vs actual budget totals
- **Balances:** Cloud Function recomputes simplified debts on expense write — never client-only ledger math
- **Comments:** on proposals, bookings, and expenses

**Out of scope**
Travel-phase Today view, Maps deep links, RevenueCat, affiliates, PDF export, photo album, multi-currency FX, email/screenshot parse, custom themes

**Key technical work**
- Collections matching §8: `trips`, with nested or subcollections for `proposals`, `bookings`, `agenda`, `expenses`, `members`
- Security rules gated by trip membership and role
- Balance Cloud Function plus audit-friendly expense history

**Exit criteria**
Planning-phase loop is demoable with a real group; first trip is free with unlimited members and no paywall

---

### Phase 2 — Monetization + Travel Phase

**Goal:** Make in-trip usefulness sticky and start converting owners at trip #2+.

**Success criteria:** Paywall gates trip #2 correctly via the Pro entitlement; on trip start date (or manual toggle), UI shifts to Travel mood; Today answers “what now + what do I owe.”

**In scope**
- **RevenueCat:** weekly + annual + pay-per-trip; single `Pro` entitlement; owner pays, members join free; paywall when creating trip #2
- **Travel phase:** auto-switch on start date + manual toggle; status `traveling`
- **Today view:** today’s agenda blocks + running personal balance / settle-up summary
- **Check-in surfacing:** address, confirmation number, and times prominent on Today and booking detail
- **Maps deep links:** open Apple/Google Maps from hotel/address (no embedded map SDK)
- **Live expense entry:** fast path from Today; existing split rules still apply
- **Settle-up UI:** Splitwise-style “A owes B $X” list (still CF-derived)

**Out of scope**
Affiliates, PDF export, trip photo album, FX snapshots, booking email/screenshot parse, custom themes

**Key technical work**
- RevenueCat SDK wiring aligned with Ascend pattern; Pro entitlement checks at trip-create
- Trip status transitions (`planning` → `traveling`) and Travel-density UI without a jarring theme switch (§2.2)
- Deep-link helpers for Maps URLs from stored addresses

**Exit criteria**
Sandbox purchase restores Pro; Travel phase is usable on a live trip without leaving the app for “what’s today”

---

### Phase 3 — Growth Loops

**Goal:** Viral share plus natural monetization that does not fight the aesthetic.

**Success criteria:** Non-users see a beautiful shared itinerary/PDF and install; hotel/flight “Book via…” uses affiliate tags without feeling like ads.

**In scope**
- **Affiliate links:** Booking.com / Expedia / Skyscanner (or chosen partners) on proposal/booking CTAs; tagged URLs only — still not a booking engine
- **PDF / share export:** editorial itinerary (cover, days, bookings, optional budget summary) for WhatsApp/email; strong invite CTA
- **Photo memories:** trip album; attach photos to the trip (and optionally day/booking); photography-forward full-bleed presentation
- Soft polish that supports share: cover photo quality, export layout

**Out of scope**
Public social feed, display/banner ads, email/screenshot auto-parse, multi-currency FX, custom themes (those remain Phase 4)

**Key technical work**
- Affiliate URL tagging on outbound book links; click attribution where partners support it
- PDF/share pipeline that matches §3 editorial layout
- Photo storage (Firebase Storage) scoped to trip membership; album UI that does not clutter planning surfaces

**Exit criteria**
Share → install path is measurable; affiliate clicks are attributed; album reinforces brand without cluttering planning

---

### Phase 4 — Polish

**Goal:** Reduce entry friction and deepen power-user trust and personalization.

**Success criteria:** Booking from a confirmation email/screenshot is faster than full manual entry; multi-currency expenses use a frozen daily FX rate; themes feel premium without breaking money clarity.

**In scope**
- **Auto-booking entry:** parse confirmation email and/or screenshot → prefill flight/hotel fields; user always confirms before write
- **Multi-currency + FX:** per-expense currency; daily FX snapshot at entry time; balances in trip base currency; auditable rate stored on the expense
- **Custom themes:** Pro accent/cover treatments within the §3 system — not a full redesign per trip
- Hardening: edge-case settle-up, past trips archive (`status: past`), export/PDF refinements as needed

**Out of scope**
Anything that turns the app into a booking engine, public social network, or ad-supported feed (§10)

**Key technical work**
- Parsing pipeline (on-device and/or Cloud Function) with mandatory user confirm step before Firestore write
- FX provider + stored rate on each expense; balance CF updated to convert via frozen rates only
- Theme tokens as constrained variants of the §3 system, gated by Pro

**Exit criteria**
Parse accuracy is good enough to trust with the confirm step; FX never silently mutates historical balances; themes do not undermine §2.3 money trust

---

## 10. What This App Is *Not*

- Not a booking engine (you link out, you don't process travel bookings directly — avoids massive compliance/liability surface)
- Not a social network (comments/votes are trip-scoped only, no public feed)
- Not a solo-itinerary tool — if a feature only makes sense for one traveler alone, it's lower priority than a feature that makes the group work better together
