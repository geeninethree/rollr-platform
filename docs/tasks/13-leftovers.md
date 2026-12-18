# Task 13: fix the leftovers from task 12

Work on branch codex/combined (currently 49490f3). Keep the Contact Sheet look, the 12px/16px corners and the pills from task 12. Copy must be very simple, plain words, and say "photographers", never "shooters". Do not change prices, trial lengths, grace period or the availability 72-hour rule.

## 1. Review wording
The showcase FAQ (and any other copy: guides, emails, Studio, docs shown to users) still says reviews come through a private link after a brief is accepted. The real rule: only the original client who sent the brief can leave a review, and only after the booking is confirmed. Creators cannot send or control review links. Find every place with the old wording (use git grep for "review") and make it match the rule.

## 2. Showcase hero goes black
On the local demo, the showcase hero (e.g. /c/priyashah at phone width) sometimes shows plain black, because the Next image optimizer times out fetching the remote Unsplash photo and returns 500. Make the hero never end up as a plain black box: for example, use a solid or blurred placeholder colour or a smaller version of the photo while it loads, and fall back to another portfolio photo or a tidy placeholder if loading fails. In demo mode, remote demo photos may skip the optimizer (unoptimized) if that is the simplest reliable fix. Do not break real uploaded photos. Check at 390px using Chrome DevTools mobile emulation (Emulation.setDeviceMetricsOverride width 390, mobile true), not --window-size.

## 3. Availability step can't be skipped
In creator signup, remove "Skip for now" from the booked dates step. Creators either confirm with one tap that they're free, or tap the days they're booked and then confirm. Keep it fast and friendly. Make sure older saved signup drafts still work.

## 4. Brief chat screenshots
Gautam wants to see the brief chat thread (the client's view and the creator's view after a brief is sent). If demo mode (NEXT_PUBLIC_DEMO_DATA=1) cannot show a sent brief thread without real sign-in, add a demo-only way to view one with mock data. Do not weaken real sign-in or real privacy (creator numbers stay private until they accept). Then capture screenshots at 390px (mobile emulation) and 1280px of: the brief thread for the client, the brief thread for the creator, and the signup booked dates step, and the Studio "Still free on these days?" prompt. Save them as PNGs in C:/Users/gauta/rollr-patches/shots-13/.

## 5. Fresh database install
Migration 00022 fails on a fresh install because creator_profiles.updated_at does not exist yet. Fix the migrations so they run in order on an empty database, without changing behaviour for databases that already ran them (prefer a safe, idempotent fix, e.g. add the column if missing before it is used). Explain in the notes how you checked it.

## Rules
- Run tsc, lint, the existing test scripts (grace, availability) and a demo production build yourself.
- Do not empty node_modules, and do not junction a temp node_modules to the real one.
- Do not commit, push or deploy. Never read .env files.
- Write the notes in docs/tasks/13-leftovers-notes.md: what changed, files, checks, what is still unverified. Plain words.
