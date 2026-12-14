# Task 06: Breezy creator sign-up (/start)

Read AGENTS.md and DESIGN.md first and obey them (never read .env files, no push, no deploy, no accounts, no paid services). The sandbox cannot write `.git`: do NOT commit; leave changes in the working tree. Contact Sheet look, plain friendly copy, "photographers" never "shooters", no jargon.

Gautam's words: "i want the creator signup to be super easy. step by step, no clutter, absolutely breezy UIUX, something that wont make them go ill do this later. Setting it up should be super easy."

## Goal
Rework the creator onboarding at `/start` (`components/onboarding/onboarding-flow.tsx`, `lib/onboarding.ts`, `lib/portfolio-rules.ts`, `lib/studio-steps.ts`) so a photographer, videographer or editor can go live in about two minutes, on a phone, without ever thinking "I'll do this later".

## The flow: 5-6 screens, ONE question per screen
1. **What do you do?** Photographer / videographer / editor, multi-select. (The first pick sets the specialty rule that decides the minimum photo count, as `lib/portfolio-rules.ts` does today; ask the specialty only if truly needed, as a follow-up chip row on the same screen, not a new screen.)
2. **Your name and city.** City from `lib/cities.ts` (first city preselected; searchable if more than ~6). Name field autofocused.
3. **Instagram or website.** One field. Accept `@handle`, a pasted instagram.com URL or a website; normalise it. Suggest their ROLLR link handle from the Instagram handle (shown live as "rollr.in/@yourhandle", editable on tap). Instagram-or-website is mandatory.
4. **Your WhatsApp number** with click-to-verify via the existing `lib/auth-phone` adapter and `app/api/auth-phone/*` (tap "Open WhatsApp", send the short code, the screen moves on by itself when verified; demo-verify in demo mode). Phone verification IS the login: no email, no password, no account wall before this point. The number stays private (never public).
5. **Your best photos.** Pick from the camera roll, multi-select, shows a friendly counter toward the specialty minimum ("4 of 10 wedding photos, nice"), thumbnails appear as each one uploads with a thin progress ring, removable with one tap. HEIC works. Use the shared `uploadCreatorImage` helper in `lib/storage.ts` so it benefits from the full-size direct-to-storage work coming in a later task. Videographers/editors follow their rule (film link etc.) but keep it to one screen.
6. **Your starting price.** One number with a price guide for their specialty (`getPriceGuide`), sensible default, quick-chip suggestions. Then done.

Everything else (CV chapters, busy dates, payment split, event gallery link, bio, packages detail, cover image) moves out of sign-up into **"Finish later" nudges in Studio** (a short, friendly checklist card, one nudge at a time). The profile **publishes automatically as soon as the rules are met** (specialty photo minimum, Instagram or website, verified number, starting price); if something is missing, say exactly what in one plain line. Keep the existing publish checks (`lib/creator-listing.ts`) as the source of truth; relax any that are not needed to go live (move them to nudges) but never the Instagram/website, the photo minimum, or watermarking.

## Feel
- Big tap targets (min 48px), the keyboard opens automatically on text screens (`autoFocus`, correct `inputMode`/`autoComplete`), Enter/Next advances, a clear back arrow, smart defaults and prefill (handle from Instagram, city preselected, price default).
- Autosave every step: local (device) and server (once the phone is verified, save the draft to the creator's profile/draft row through a server route; add a NEW numbered migration only if a draft column is truly missing, never edit applied migrations). Resume exactly where they left off, on the same device or after verifying the number on another.
- A thin progress bar and honest "about 2 min left" style copy that updates by step.
- Smooth spring transitions between steps using `lib/motion.ts`; fully reduced-motion safe; no layout jumps; works at 360px.
- No clutter: no side panels, no tips lists, no tiny uppercase labels. One heading, one input, one button.
- **Finish on a live preview** of their real showcase page (scaled card or iframe-free preview built from the draft) plus a one-tap share moment: copy link, share via WhatsApp, and the existing QR/story image. Copy: "You're live." (or "You're almost live: add 2 more photos" if not yet published).
- Sign-up answers carry straight into Studio: when they open Studio the draft is already filled from this flow (map onboarding fields to the Studio draft in `lib/studio.ts` / `app/(private)/studio/page.tsx`), nothing asked twice; the draft is applied once and cleared locally.
- Demo mode must work end to end without Supabase.
- The final step's pricing note must read "Free for 15 days. No card needed." (the flat 15-day free trial is Gautam's decision; a later task wires the trial logic, so read the number from `lib/plans.ts` if a config exists).

## Test it yourself
`npx tsc --noEmit`, `npm run lint`, `npm run build` with `NEXT_PUBLIC_DEMO_DATA=1` in the process env (cached fonts are fine if Google Fonts is blocked; say so). In demo mode, walk the flow with curl/scripts as far as non-browser tests allow (verify routes, draft save/resume route, publish-rule check function unit-style, Instagram/website normalisation, handle suggestion). Check `/start` stays noindex.

## Deliverable
`docs/tasks/06-breezy-signup-notes.md` (under half a page): the new screens in order, what moved to Studio nudges, routes added, check results, what could not be verified (no real browser, no live Supabase), decisions for Gautam.
