# Task 12: availability prompts, overflowing titles, rounded corners

Branch: codex/combined (currently at f7566df, task 11). Work only on this branch.

## 1. Availability
Today creators mark booked dates on a busy calendar in Studio. The only prompt is an optional "Finish later" nudge, shown only while no busy dates are set. Signup never asks for availability. Nothing asks creators to update it again, and there is no record of when they last confirmed it. A brief is blocked only when that date is marked booked, so a stale calendar makes a creator look free.

Gautam wants creators prompted to set up availability and to update it every day, so briefs land on days they are really free.

Do this:
- Add one easy availability step near the end of creator signup: mark the dates you are already booked. Keep it breezy, one question per screen, and allow skipping, but make the prompt clear.
- Once a day, when a published creator opens Studio, show a short "Still free on these days?" check. They confirm in one tap, or mark new booked dates. Keep it small and friendly, not a wall.
- Record when the creator last confirmed availability (a new migration, 00037, do not edit older migrations).
- If availability has not been confirmed for 3 days, clients see "Availability not recently updated" on the showcase and directory card instead of the dates being treated as freshly confirmed. Do not hide the creator from search for this.
- Keep the existing rule that a brief is blocked on a date marked booked.
- Editors who work remotely still get the prompt, worded simply.

## 2. Text overflowing its box
On the phone home page, the category cards under "Who do you need?" have titles "PHOTOGRAPHERS" and "VIDEOGRAPHERS" that run into and past the right edge of the card. Make those titles fit inside the card on phones, by sizing them to the space or wrapping. Check other pages at 390px wide for text that spills outside its box or the screen, and fix clear cases. Do not change the desktop design beyond what is needed.

## 3. Rounded corners
The design is very square: globals.css sets --radius to 2px, and tailwind.config.ts caps rounded-xl, rounded-2xl and rounded-3xl at 4px.
- Give buttons, input boxes, photo cards, and the brief and signup panels gently rounded corners, about 12 to 16px.
- Make small labels and filter chips fully rounded pills.
- Keep the big headings and the dark, yellow-on-black Contact Sheet look. Do not make it look like a generic soft template.
- Keep the Apple-like motion.

## Do not
- Do not change prices, trial lengths, the 2-day grace period, or other business rules.
- Say "photographers", never "shooters", in user-facing copy.
- Never read or print .env files. Do not deploy, push, or create accounts. Do not commit; leave changes in the working tree.
- Do not delete or empty node_modules. If you need a clean check, copy files elsewhere, and never link a temporary folder's node_modules to the real one.

## Checks
Run npx tsc --noEmit, npm run lint, and the demo build with NEXT_PUBLIC_DEMO_DATA=1. Add a small check for the 3-day stale availability rule.

## Notes
Write docs/tasks/12-availability-ui-notes.md in plain language: what changed, the files, what the checks showed, and anything left unverified.
