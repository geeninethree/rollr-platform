# Task 02: Review and improve the redesign

Goal: a careful senior review of everything on this branch stack (the Contact Sheet redesign, privacy lockdown, briefs API, upload pipeline, Google visibility), then make the improvements you judge worthwhile. Read AGENTS.md and DESIGN.md first and obey them. The sandbox cannot write `.git`, so do NOT commit: leave clean, logical changes in the working tree and say what groups they fall into in your notes (the reviewer will commit them).

## Look at
- **Code quality and bugs:** dead code, duplicated logic, unsafe casts, missing error/empty/loading states, race conditions, stale closures, anything that can throw at runtime. Fix real bugs first.
- **Privacy and security:** creator phone/email must never reach a public page, API response, JSON-LD, OG image or client bundle. Check the briefs API, the upload route, notify routes, auth-phone routes, middleware, and Supabase queries/migrations for leaks or missing checks.
- **Accessibility:** labels, focus order and focus rings, keyboard use of the one-question-per-screen onboarding, contrast (ink/paper/amber), alt text, tap targets (min 44px on mobile), aria for dialogs/menus, `prefers-reduced-motion` honoured everywhere motion is used.
- **Performance:** server vs client components (push work to the server where it is safe), image sizes/`sizes`/priority, bundle weight (heavy client imports, `motion` usage), layout shift, font loading.
- **Mobile layout:** check the main flows at 360px and 390px widths: home, directory, showcase, onboarding, brief form, shortlist, studio.
- **Motion:** smooth, Apple-like, 60fps (transform/opacity), consistent springs from `lib/motion.ts`, reduced-motion fallback.
- **Copy:** "photographers" never "shooters" in visible text; plain human short copy; no jargon or "AI speak"; no theming around one city (cities come from `lib/cities.ts`).
- **Design:** keep the Contact Sheet direction exactly. Do NOT redesign the look, change the palette, fonts or layout concept. Fix inconsistencies with DESIGN.md only.

## Rules
- Make improvements that are clearly worthwhile and low-risk. Skip big rewrites and anything speculative. Do not add dependencies or paid services. Keep internal identifiers (`shootPrice` etc.).
- Never read `.env*` files. No push, no deploy.
- Run `npx tsc --noEmit`, `npm run lint`, `npm run build` (with `NEXT_PUBLIC_DEMO_DATA=1` in the process environment) at the end and fix what you break. Also curl-check the main pages in demo mode.

## Deliverable
Write `docs/tasks/02-review-improve-notes.md`: a short, plain summary. Sections: What I fixed (grouped), What I left alone and why, Things Gautam should decide, Check results. Keep it under one page.
