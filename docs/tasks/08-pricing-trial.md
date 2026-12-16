# Task 08: Flat 15-day free trial, then ₹299 a month

Read AGENTS.md and DESIGN.md first and obey them (never read .env files, no push, no deploy, no accounts, no paid services). The sandbox cannot write `.git`: do NOT commit; leave changes in the working tree. Plain human copy, "photographers" never "shooters".

Gautam's decision: **every creator gets a flat 15 days free, then ₹299 a month.** Remove the old rule "free period extends until the first approved brief" entirely (no brief-based extension, no 60-day cap, nothing).

## Do
1. `lib/plans.ts`: one config: `TRIAL_DAYS = 15`, price 299 INR/month. Delete the "until first brief" switch and any code that uses it. Keep price and trial length changeable in this one place.
2. Trial logic (client + server + DB): trial starts when the listing is first published (or sign-up if there is no publish event; pick the one the existing schema supports and say which). A creator is "active" while the trial is running or a paid subscription is active. Add a new numbered migration (never edit applied ones) with whatever is needed: columns for `trial_ends_at` / `subscription_status` / `paid_until` if missing, a SQL function or view `creator_is_listed(creator_id)` and use it in the public directory view/policies so unpaid expired profiles disappear from the public directory and search. Payments are not wired yet: provide an admin-only way to mark a creator as paid (reuse the admin area) and leave a clear adapter hook for Razorpay later; do not integrate any payment provider.
3. When the trial ends unpaid: the profile is **hidden from the directory, search, home listings and the sitemap**; the showcase page `/c/[handle]` still opens for direct visitors but the brief button is switched off and replaced by a polite line, "Not taking bookings right now." (no mention of payment to clients). The server must also refuse new briefs for such a creator in `/api/briefs` (friendly error), not only hide the button. The showcase for an expired creator must be `noindex`.
4. Creator side: Studio shows a plain trial banner ("12 days left of your free trial. Then ₹299 a month.") and, after expiry, a plain "Your listing is hidden. Pay ₹299 to show it again." with a placeholder action (no real payment). Onboarding's last screen says "Free for 15 days. No card needed."
5. Copy sweep: replace every mention of "2 weeks", "14 days", "until your first brief", "first approved brief", "founding member" etc. in app, docs and emails with the new rule (use config values, not hard-coded numbers, where code allows). Check `lib/plans.ts`, onboarding, studio, tools/pricing pages, terms/refunds, email templates, README/docs.
6. Demo mode must keep working without Supabase (mock creators have a trial state; make at least one demo creator expired to prove hiding works).

## Test it yourself
`npx tsc --noEmit`, `npm run lint`, `npm run build` with `NEXT_PUBLIC_DEMO_DATA=1` in the process env (cached fonts fine if Google Fonts is blocked). Curl in demo mode: expired creator absent from `/photographers`, `/` and `/sitemap.xml`; `/c/<expired>` shows the polite line, no brief button, noindex; `/api/briefs` refuses it; an active creator is unchanged. Small unit-style check of the trial-date logic (day 14, 15, 16).

## Deliverable
`docs/tasks/08-pricing-trial-notes.md` (under half a page).

