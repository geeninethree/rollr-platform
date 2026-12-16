# Task 11 — Two-day listing grace period

Published creators stay in search, keep their showcase indexable, and can receive briefs for 48 hours after the later of their trial end and their paid-through date. At the cutoff, the listing leaves search, the showcase is marked `noindex`, and the brief button says “Not taking bookings right now.” Studio shows whether the free trial or paid month ended and how many days are left, rounded up. The ₹299 monthly price and the 15- and 30-day trial lengths are unchanged.

## Files changed

- `lib/plans.ts` adds `GRACE_DAYS` and applies the cutoff used by the showcase and brief API.
- `supabase/migrations/00036_grace_period.sql` gives the search view and the database brief check the same cutoff through `creator_is_listed`. Earlier migrations are unchanged.
- `app/(private)/studio/page.tsx` adds the grace-period message.
- `lib/email.ts` treats a creator in grace as listed in publication emails.
- `scripts/test-grace-period.mjs` checks both trial and paid periods at one day before expiry, at expiry, one day into grace, and on both sides of the 48-hour cutoff. It also checks which date wins when a payment ends before the trial.

## Checks

- `node scripts/test-grace-period.mjs` passed on Node 24.
- `npx tsc --noEmit` and `npm run lint` passed.
- The demo build with `NEXT_PUBLIC_DEMO_DATA=1` initially failed because the sandbox blocked Google Fonts and the npm registry. It passed on retry with temporary local font responses and the lockfile repair skipped in the verification copy. The installed Next.js was 14.2.35, while `package.json` pins 15.5.29, so the build with the pinned version and live font downloads remains unverified.
- TypeScript, lint, and the demo build ran in a temporary copy with no `.env` files. The migration was reviewed but has yet to run on Supabase. The Studio message has yet to be checked in a browser.
