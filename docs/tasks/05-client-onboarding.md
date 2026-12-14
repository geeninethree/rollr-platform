# Task 05: Client sign-up and brief thread

Read AGENTS.md and DESIGN.md first and obey them (never read .env files, no push, no deploy, no accounts, no paid services). The sandbox cannot write `.git`: do NOT commit; leave changes in the working tree. Contact Sheet design, plain human copy, "photographers" never "shooters", no jargon.

## Context
- Clients send a brief; the creator's phone number stays private until the creator accepts; then ROLLR shows an "Open WhatsApp" hand-off to the client. Clients and creators exchange short text messages on the brief until accept.
- Already built: `/api/briefs` (Turnstile, rate limits, consent), `lib/auth-phone` (click-to-verify: the client taps "Open WhatsApp" and sends a short code to ROLLR's number; `app/api/auth-phone/*` start/status/webhook/demo-verify), thread schema in `supabase/migrations/00024_phone_verify_and_thread.sql`, notify adapter (`lib/notify`). Read these first. Use the existing schema (add a NEW numbered migration only if something is truly missing; never edit applied migrations).

## Build
1. **Client sign-up, VERY simple:** name + WhatsApp number only, one question per screen, calm motion (follow the creator onboarding style in `components/onboarding`). Verify the number with the existing click-to-verify flow (works in demo mode via demo-verify). After verifying, the client continues straight to what they were doing (usually sending a brief). No password, no email required. Returning verified clients are recognised (the existing verified-phone cookie) and not asked again. A client can reach a "My briefs" page (`/my-briefs`) showing their briefs and statuses.
2. **Brief thread UI (text only):** a thread per brief for the client (`/my-briefs/[id]` or a sheet) and for the creator (in the creator inbox, `components/inquiry/creator-inbox.tsx`). Short text messages, newest at bottom, sent via a server route using the thread schema; rate limited; plain-text only (escape everything; no links auto-opened, no images); max length; no phone numbers or contact details leak before accept (simple server-side check that masks digit runs of 8+ and obvious emails in messages until the brief is accepted, with a gentle hint "Phone numbers are shared after the photographer accepts").
3. **Accept hand-off:** when the creator accepts, the client sees an "Open WhatsApp" button (wa.me link built server-side from the creator's number, only after accept, only for the client who owns the brief). The creator sees the client's WhatsApp the same way. Check these are not reachable before accept.
4. Respect reduced motion; tap targets >= 44px; keyboard accessible; works at 360px width.
5. Demo mode must work end to end without Supabase (local/mock fallback), as the rest of the app does.

## Test it yourself
`npx tsc --noEmit`, `npm run lint`, `npm run build` with `NEXT_PUBLIC_DEMO_DATA=1` in the process env (cached fonts are fine if Google Fonts is blocked; say so). Start the app in demo mode and curl the flow: start verify, demo-verify, status, send a brief, post a thread message (check masking of a phone number before accept), accept, confirm the WhatsApp link only appears after accept. Verify private pages stay noindex.

## Deliverable
`docs/tasks/05-client-onboarding-notes.md` (under half a page): what was built, routes, check results, decisions for Gautam, anything not verified (e.g. real Supabase).
