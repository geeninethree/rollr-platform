# Task 13 — Reviews, showcase, signup and brief chat

## Changes

- The showcase FAQ and profile review section say that only the client who sent the brief can review after confirming the booking. The tools page no longer offers a review request in the delivery note. The Supabase setup page drops the old review-link wording. Files are `lib/cv.ts`, `components/creators/reviews-section.tsx`, `app/(private)/tools/page.tsx`, and `app/(private)/setup/supabase/page.tsx`.
- The showcase hero has a framed placeholder while the photo loads and if it fails. Sample Unsplash heroes load straight from Unsplash. Uploaded photos still use the Next.js image optimizer. Files are `app/c/[handle]/page.tsx` and `components/showcase/showcase.tsx`.
- Signup asks creators to tap “I’m free” or mark their booked days and confirm. Older unfinished drafts that skipped this step return to it with their other answers saved. Files are `components/onboarding/onboarding-flow.tsx`, `components/onboarding/use-onboarding-draft.ts`, and `app/api/onboarding/route.ts`.
- Demo builds show a sample conversation at `/demo/brief/client` and `/demo/brief/creator`. The pending brief shows both sides of the chat without sharing phone numbers. Sample replies stay in the open preview. Files are `app/(private)/demo/brief/[side]/page.tsx` and `components/inquiry/brief-thread.tsx`.
- `supabase/migrations/000210_creator_profile_timestamp.sql` adds the nullable `creator_profiles.updated_at` column before migration 00022 needs it. An existing column keeps its values and settings. Migration 00022 can still fall back to the current time when that column is empty.

## Checks

- `npx tsc --noEmit`, `npm run lint`, and `npm run build` passed in a workspace copy that excluded all environment files, with `NEXT_PUBLIC_DEMO_DATA=1` set for the commands. The first build hit blocked Google Fonts access and file tracing above the workspace. The passing build used the original font files from the local Next.js cache and set the tracing root in the check copy.
- `node scripts/test-grace-period.mjs`, `node scripts/test-availability.mjs`, `node scripts/test-brief-contact.cjs`, and `git diff --check` passed.
- Chrome DevTools ran at 390px with mobile emulation on, and at 1280px with mobile emulation off. The 390px showcase displayed its placeholder when the image request was blocked. It also loaded over the direct Unsplash URL when DevTools supplied the cached copy of that same photo. The four requested screens fit both widths. Both brief views kept the phone number hidden, and unauthenticated requests for a normal brief returned 401 for both sides. Both sample URLs returned 404 with demo mode off.
- In the demo signup, an older submitted draft without availability returned to the calendar. Marking a date saved one booked day and choosing “I’m free” saved an empty calendar. Both saved a confirmation time. I aged the demo confirmation by one day in Chrome to show the Studio prompt, then verified that confirming closed it.
- I checked the numbered SQL files in order and confirmed the new file sorts before 00022, whose backfill reads the column. The new SQL adds the column only when it is missing. Earlier migration files have no edits. Supabase can include an earlier migration that is missing from an existing database’s history with `--include-all`. [Supabase CLI reference](https://supabase.com/docs/reference/cli/introduction)

## Screenshots

The sandbox denied writes to `C:/Users/gauta/rollr-patches/shots-13/`. All nine PNGs are in `tmp-email-preview/shots-13/` in the workspace.

| Screen | 390px | 1280px |
| --- | --- | --- |
| Client brief | [PNG](../../tmp-email-preview/shots-13/brief-client-390.png) | [PNG](../../tmp-email-preview/shots-13/brief-client-1280.png) |
| Creator brief | [PNG](../../tmp-email-preview/shots-13/brief-creator-390.png) | [PNG](../../tmp-email-preview/shots-13/brief-creator-1280.png) |
| Signup booked dates | [PNG](../../tmp-email-preview/shots-13/signup-booked-dates-390.png) | [PNG](../../tmp-email-preview/shots-13/signup-booked-dates-1280.png) |
| Studio availability prompt | [PNG](../../tmp-email-preview/shots-13/studio-availability-prompt-390.png) | [PNG](../../tmp-email-preview/shots-13/studio-availability-prompt-1280.png) |
| Showcase image fallback | [PNG](../../tmp-email-preview/shots-13/showcase-hero-fallback-390.png) | |

## Still unverified

- A full run on an empty Supabase database and a run against an existing database. This sandbox has no local PostgreSQL or Docker setup.
- Live Supabase sign-in, live uploaded photos, live Unsplash fetches, and WhatsApp delivery.
