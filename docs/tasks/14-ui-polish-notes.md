# Task 14 UI polish

## Changes

- Shortlist hearts are circular with a 44 × 44 px tap target. Selecting a heart still fills it grease red. `CreatorCard` is the sole caller and supplies the cards on home and all three directory pages. The button lives in `components/shortlist/heart-button.tsx`.
- The showcase uses a warm framed panel with the creator’s initials while the hero photo is loading, missing, or unavailable. A loaded photo keeps its existing crop, shading, and motion. The panel lives in `components/showcase/showcase.tsx`.
- Signup shows “I'm free, continue” on an empty calendar and “Confirm booked dates” after a day is marked. The step still requires confirmation. Calendar weekday labels are easier to read, and booked dates use a red border and strike with paper text. The signup and Studio share the calendar in `components/availability/busy-calendar.tsx`. The button label lives in `components/onboarding/onboarding-flow.tsx`.
- Directory card details wrap and use higher-contrast text. The directory count, search placeholder, and weekend dates are easier to read. The quick search and date fields have 12 px corners. The files are `components/creators/creator-card.tsx`, `components/discover/category-view.tsx`, and `components/discover/sentence-search.tsx`.
- The showcase film and social links have 12 px corners. The open FAQ icon stays within its row, and gallery captions and booked dates have higher contrast. The home chooser label and shared footer fine print also have higher contrast. The files are `components/showcase/showcase.tsx`, `components/discover/home-view.tsx`, and `components/layout/footer.tsx`.
- Updated the trial test’s signup fixture to confirm an empty calendar so it can reach publication under the current signup rules. Trial behavior and assertions are unchanged. The fixture lives in `scripts/test-combined-trials.mjs`.

## Checks

- `npx tsc --noEmit`, `npm run lint`, and `npm run build` passed with `NEXT_PUBLIC_DEMO_DATA=1` set in the process environment. The check copy excluded every environment file and used cached Archivo and JetBrains Mono files and a workspace tracing root.
- All six local test scripts passed. These cover grace periods, availability, brief contact masking, uploads, trial lengths, and the product review demo. The upload script skipped its HEIC case because the installed Sharp binary cannot encode the fixture. The Supabase SQL scripts require a database, which was unavailable locally.
- Chrome DevTools used `Emulation.setDeviceMetricsOverride` with `mobile: true` at 390 px and `mobile: false` at 1280 px. Home, all three directories, the showcase, signup, and both brief views fit the viewport. Home and the directories showed round 44 px hearts, and selecting and clearing a directory heart worked at both widths.
- The demo photos came from the local image cache. The fallback appeared both when Chrome blocked a photo request and when a published demo profile had no hero photo. It disappeared when the photo loaded. Both signup choices published successfully and saved the right booked dates and a confirmation time.
- `git diff 1b32a99 --check` passed.

## Screenshots

| Screen | 390 px | 1280 px |
| --- | --- | --- |
| Directory hearts | [PNG](../../tmp-email-preview/shots-14/directory-hearts-390.png) | [PNG](../../tmp-email-preview/shots-14/directory-hearts-1280.png) |
| Showcase fallback | [PNG](../../tmp-email-preview/shots-14/showcase-fallback-390.png) | [PNG](../../tmp-email-preview/shots-14/showcase-fallback-1280.png) |
| Signup with no booked dates | [PNG](../../tmp-email-preview/shots-14/signup-free-390.png) | [PNG](../../tmp-email-preview/shots-14/signup-free-1280.png) |
| Signup with one booked date | [PNG](../../tmp-email-preview/shots-14/signup-booked-390.png) | [PNG](../../tmp-email-preview/shots-14/signup-booked-1280.png) |

## Left as-is

- The city copy and directory sentence “I need a good photographer…” are unchanged. The checked-out city config currently lists Mumbai only.
- Both brief thread views fit at both widths and needed no component changes. The Contact Sheet frame labels, sentence selector underlines, and disabled past calendar dates keep their existing treatments.
- Live services and uploaded production photos were outside the local demo check.

The branch advanced from `1b32a99` to `5330b7e` during the run. That commit contains the first three edits. I ran no Git write commands, and the later edits and these notes are in the working tree.
