# Task 10 · Combine tasks 06+07 with 08+09, then apply Gautam's decisions

## Part A · Finish the merge
You are on branch `codex/combined`, which starts from `codex/full-size-uploads` (tasks 06 breezy creator sign-up and 07 full-size direct uploads). A merge of `codex/product-review` (tasks 08 pricing trial and 09 product review) is in progress and has conflicts in:
- app/(private)/studio/page.tsx
- app/c/[handle]/story/route.tsx
- components/onboarding/onboarding-flow.tsx
- lib/cv.ts
- lib/plans.ts
- lib/showcase.ts

Resolve every conflict so BOTH sides survive: keep the task 06 breezy phone-first sign-up, drafts and Studio handoff, and task 07 full-size direct uploads, AND keep task 08 trial/paid listing rules and task 09 privacy fixes (rate card privacy, contact masking, shortlist/image checks). Remove all conflict markers. Do not commit.

Migration numbers clash. Renumber so the order is:
- 00028_creator_onboarding_draft.sql (task 06)
- 00029_full_size_originals.sql (task 07)
- 00030_listing_trials.sql (was 00028 from task 08)
- 00031_public_rate_card_privacy.sql (was 00029 from task 09)
Update any references to the old numbers in code, docs and tests.

Task 06 hit its time limit earlier and wrote no notes. Check docs/tasks/06-breezy-signup.md and finish anything it asked for that is missing.

## Part B · Gautam's decisions (implement these)
1. Reviews: no fake or self-written reviews. A review can only be left by the original verified client of that brief, and only after that client confirms the booking happened. The creator must not be able to issue or control review links. Older review invitations must follow the same rule.
2. Repeat free trials: a creator may sign up again, but block a new free trial when the new listing duplicates an earlier one by real name, phone number, email, or a clearly similar profile (same business name, handle or portfolio). Flag suspected duplicates for admin review instead of silently banning, and let admin allow a genuine team or recycled number.
3. "Starts from" prices: add guardrails so a cheap package cannot be used as the displayed starting price when it does not match the category or scope being offered. The starting price must come from a real package for that category, with a sensible minimum per category.
4. Brief spam: prevent it. Add a per-creator flood limit, expire old pending briefs so they cannot be accepted later, and if the database rate limiter fails, do not silently fall back to weaker limits.
5. Trial length: the first 10 creators whose listings are published get 30 days free. Everyone after that gets the existing 15 days. Keep Rs 299/month after the trial. Count the first 10 by first publication order, and republishing must not change it.
6. Admin payments: let an admin correct a mistaken paid-through date, including shortening it, and record who changed it, the old and new dates, and a reason.

Do not change the Rs 299 price. Do not deploy, push or create accounts. Never read .env files.

## Checks and notes
Run TypeScript, lint and the demo build yourself (NEXT_PUBLIC_DEMO_DATA=1). Write docs/tasks/10-combined-notes.md in plain language: what you merged, migration renumbering, what you changed for each decision, what passed, and anything left undone or needing Gautam.
