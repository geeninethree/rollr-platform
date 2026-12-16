# Task 11: 2-day grace period after a trial or paid month ends

Branch: codex/combined (currently at 47ffb27, task 10). Work only on this branch.

## Decision from Gautam (16 Dec 2026)
When a creator's free trial ends and they have not paid, they get a 2-day grace period before they disappear from search. The same 2 days apply when a paid month ends and they have not renewed.

## What to change
- Today a listing is hidden as soon as access ends. In lib/plans.ts, planState returns "due" once the trial is over and there is no active paid period, and creatorIsListed is true only for "free" or "paid". In the database, creator_is_listed(uuid) from migration 00030 requires trial_ends_at > now() or an active paid_until > now().
- Add a 2-day grace after the later of trial_ends_at and paid_until (when paid_until exists). During those 2 days the creator stays listed in search, their showcase stays as it is for a listed creator, and they can still receive briefs. After the 2 days, the current unpaid behaviour applies unchanged: hidden from search, showcase noindex, brief button says "Not taking bookings right now".
- Keep the app logic and the database logic in agreement. Put the database change in a new migration 00036_grace_period.sql that replaces creator_is_listed. Do not edit older migrations.
- In Studio, if the creator is in the grace period, say so in plain words, for example "Your free trial has ended. You're still listed for 2 more days." Keep it short and friendly.
- Add a GRACE_DAYS = 2 constant in lib/plans.ts.

## Do not
- Do not change the price (Rs 299 a month), the 15-day or 30-day trial lengths, or any other business rule.
- Say "photographers", never "shooters", in any user-facing copy.
- Never read or print .env files. Do not deploy, push, or create accounts. Do not commit; leave changes in the working tree.

## Checks
Run npx tsc --noEmit, npm run lint, and the demo build with NEXT_PUBLIC_DEMO_DATA=1. Add or extend a small check that covers: last trial day, 1 day after trial end (still listed), just after 2 days (hidden), and the same around a paid_until date.

## Notes
Write docs/tasks/11-grace-period-notes.md in plain language: what changed, the files, what the checks showed, and anything left unverified.
