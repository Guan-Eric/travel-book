---
name: Detailed Phase Roadmap
overview: Expand Constitution §9 into a detailed four-phase product/engineering roadmap covering goals, features, data/tech work, out-of-scope, and exit criteria for each phase—written into the constitution as the single source of truth.
todos:
  - id: rewrite-s9
    content: Replace Constitution.md §9 with the detailed 4-phase roadmap (goals, scope, out-of-scope, tech, exit criteria per phase)
    status: completed
  - id: cross-cutting
    content: Add cross-phase constraints and dependency order so §9 stays aligned with §§1–2, §5–6, §8, §10
    status: completed
isProject: false
---

# Detailed 4-Phase Roadmap

## Deliverable

Rewrite **§9 Phased Roadmap** in [`Constitution.md`](Constitution.md) into a detailed, actionable roadmap. Keep §§1–8 and §10 unchanged except a one-line pointer in §9 if needed. No app scaffolding in this pass—docs only.

---

## Phase 1 — MVP (Planning Loop)

**Goal:** Prove propose → discuss → vote → confirm + shared expenses feel good for a real group trip.

**Success criteria:** One friend group runs a full planning cycle end-to-end offline-capable; balances stay correct after concurrent expense edits.

### Product scope
- **Scaffold:** Expo + RN + NativeWind theme per §3; Firebase Auth (anonymous → email link); Firestore + offline persistence; basic nav shell
- **Trip creation:** name, dates or TBD, cover photo, city/leg list; trip status `planning`
- **Invite & roles:** shareable link/code; roles `owner | editor | viewer`
- **Proposals & voting:** types hotel / flight / activity / food; 👍/👎/❤️; threaded comments; attach link, price, photo
- **Bookings:** convert voted proposal → confirmed booking; hotel: paste link/address + manual check-in/out; transit: manual number/times/cost (no email parse)
- **Agenda:** day-by-day loose blocks (not minute-precise); reorder within a day
- **Expenses:** add expense, equal / custom % / itemized split; categories flights/lodging/activities/food/other; estimated vs actual budget totals
- **Balances:** Cloud Function recomputes simplified debts on expense write (never client-only ledger math)
- **Comments:** on proposals, bookings, expenses

### Explicitly out of scope
Travel-phase Today view, Maps deep links, RevenueCat, affiliates, PDF, photo album, FX, email parse, custom themes

### Tech / data milestones
- Collections matching §8 sketch: `trips`, nested or subcollections for `proposals`, `bookings`, `agenda`, `expenses`, `members`
- Security rules by trip membership + role
- Balance CF + audit-friendly expense history

### Exit
Planning-phase loop demoable; first trip free/unlimited members works without paywall

---

## Phase 2 — Monetization + Travel Phase

**Goal:** Make in-trip usefulness sticky and start converting trip #2+ owners.

**Success criteria:** Paywall gates trip #2 correctly via Pro entitlement; on trip start (or toggle), UI shifts to Travel mood; Today answers “what now + what do I owe.”

### Product scope
- **RevenueCat:** weekly + annual + pay-per-trip; single `Pro` entitlement; owner pays, members free; paywall at create trip #2
- **Travel phase:** auto-switch on start date + manual toggle; status `traveling`
- **Today view:** today’s agenda blocks + running personal balance / settle-up summary
- **Check-in surfacing:** address, confirmation #, times prominent on Today / booking detail
- **Maps deep links:** open Apple/Google Maps from hotel/address (no embedded map SDK)
- **Live expense entry:** fast path from Today; split still applies
- **Settle-up UI:** Splitwise-style “A owes B $X” list (still CF-derived)

### Explicitly out of scope
Affiliates, PDF export, trip photo album, FX snapshots, booking email parse, custom themes

### Exit
Sandbox purchase restores Pro; Travel phase usable on a live trip without leaving the app for “what’s today”

---

## Phase 3 — Growth Loops

**Goal:** Viral share + natural monetization that doesn’t fight the aesthetic.

**Success criteria:** Non-users see a beautiful shared itinerary/PDF and install; hotel/flight “Book via…” uses affiliate tags without feeling like ads.

### Product scope
- **Affiliate links:** Booking.com / Expedia / Skyscanner (or chosen partners) on proposal/booking CTAs; tagged URLs only—still not a booking engine
- **PDF / share export:** editorial itinerary (cover, days, bookings, optional budget summary) for WhatsApp/email; strong invite CTA
- **Photo memories:** trip album; attach photos to trip (and optionally day/booking); photography-forward full-bleed presentation
- Soft polish that supports share: cover photo quality, export layout

### Explicitly out of scope
Public social feed, display/banner ads, email/screenshot auto-parse, multi-currency FX, custom themes (those remain Phase 4)

### Exit
Share → install path measurable; affiliate clicks attributed; album reinforces brand without cluttering planning

---

## Phase 4 — Polish

**Goal:** Reduce entry friction and deepen power-user trust/personalization.

**Success criteria:** Booking from confirmation email/screenshot is faster than full manual entry; multi-currency expenses use a frozen daily FX rate; themes feel premium without breaking money clarity.

### Product scope
- **Auto-booking entry:** parse confirmation email and/or screenshot → prefill flight/hotel fields; user always confirms before write
- **Multi-currency + FX:** per-expense currency; daily FX snapshot at entry time; balances in trip base currency; auditable rate stored on expense
- **Custom themes:** paid (Pro) accent/cover treatments within §3 system—not a full redesign per trip
- Hardening: edge-case settle-up, past trips archive (`status: past`), export/PDF refinements as needed

### Exit
Parse accuracy good enough to trust with confirm step; FX never silently mutates historical balances; themes don’t undermine §2.3 money trust

---

## Cross-phase constraints (call out in §9)

- Protect wedge: group decision-making + group budgeting over solo-itinerary creep (§1, §10)
- Money correctness > aesthetic whenever they conflict (§2.3)
- First trip always full-featured free (§2.5, §6)
- Not a booking engine / not a social network / not solo-first (§10)

---

## Doc structure to write into §9

For each phase, use a consistent template:

1. Goal + success criteria  
2. In scope (bullets mapped to §5 features)  
3. Out of scope  
4. Key technical work  
5. Exit criteria  

Add a short **Dependency order** note: Phase 1 foundation → Phase 2 paywall/travel → Phase 3 growth → Phase 4 polish; no skipping Phase 1 data/money correctness.
