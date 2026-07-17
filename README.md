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

Deploy rules + balance function:

```bash
cd functions && npm install && npm run build && cd ..
npx -y firebase-tools@latest deploy --only firestore:rules,functions --project travel-book-dev
```

See [Constitution.md](Constitution.md) §9 for the roadmap.
