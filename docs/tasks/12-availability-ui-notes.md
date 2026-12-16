# Task 12 — Availability and mobile layout

Creator signup asks for booked dates after the pricing step. Creators can confirm an empty calendar or skip the step. Signup saves confirmed dates with the listing. In Studio, published creators get a short check each day, using India time. They can confirm the calendar with one tap or open it to edit dates. The calendar stays editable after confirmation.

After 72 hours, or if a creator has never confirmed, clients see “Availability not recently updated” on the directory card and showcase. The brief form and shared shortlist use the same wording when availability is unknown. Creators stay visible in search. Dates already marked booked still block briefs.

On phones, the home category titles size to the width of each card. The directory search can wrap long selections, and the showcase FAQ keeps the expand icon beside its question. Buttons and fields have 12px corners, photo cards and signup and brief panels have 16px corners, and small labels and filter chips use pill shapes.

## Files

- `components/onboarding/onboarding-flow.tsx`, `components/onboarding/signup-phone.tsx`, `components/onboarding/signup-work.tsx`, `app/api/onboarding/route.ts`, and `lib/onboarding.ts` cover signup, including drafts from before the new step.
- `app/(private)/studio/page.tsx`, `components/studio/availability-check.tsx`, `components/availability/busy-calendar.tsx`, `components/studio/finish-later.tsx`, and `lib/studio-steps.ts` cover Studio and the calendar.
- `supabase/migrations/00037_availability_confirmation.sql`, `lib/creator-listing.ts`, `lib/directory.ts`, `lib/studio.ts`, `lib/types.ts`, and `lib/busy-dates.ts` store, read, and check confirmation. `lib/mock-data.ts` supplies both fresh and stale examples in demo mode.
- `components/creators/creator-card.tsx`, `components/showcase/showcase.tsx`, `components/inquiry/send-brief-dialog.tsx`, and `app/(private)/s/[payload]/page.tsx` show availability to clients.
- `components/discover/category-chooser.tsx`, `components/discover/home-view.tsx`, `components/discover/sentence-search.tsx`, `components/ui/badge.tsx`, `components/ui/sheet.tsx`, `app/globals.css`, `tailwind.config.ts`, and `DESIGN.md` cover the layout fixes and corner styles.

## Checks

- `node scripts/test-availability.mjs` passed. It checks just before, at, and after the 72-hour cutoff, an absent confirmation, daily rollover, and booked dates. The existing grace-period check passed too.
- `npx tsc --noEmit`, `npm run lint`, and the demo production build passed with Next.js 15.5.29 in an isolated copy with no environment files. The initial build hit sandbox errors reaching Google Fonts and tracing files above the copy. The successful build used local substitute fonts and set the tracing root to the copy for verification.
- At 390px, headless Chrome found no text overflow on the home page, three directories, two showcases, brief sheet, creator signup and calendar, sign-up and login forms, Studio, pricing, the job board, and the client guide. The brief sheet showed the stale message for an unbooked date, and the showcase kept booked dates disabled.
- Browser checks also covered saving and skipping the editor signup calendar, revisiting Studio after confirming, and seeing the prompt again the next day. The home category titles fit at 1440px as well.

## Still unverified

- Migration 00037 and the availability save and publication paths still need a live Supabase check. The browser checks used demo data and mocked signup and client verification responses. Demo Studio saves to browser storage.
- The live Google Fonts and remote photos were unavailable in the sandbox.
