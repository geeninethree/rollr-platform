# Task 15 directory sentence

The default sentence now starts with “I need a photographer”, “I need a videographer”, or “I need an editor”. The native style picker shows “Any style” below the sentence when no style is selected. Selecting a style moves the picker inline and uses the article for the style word. Selecting “any style” again restores the default sentence, and focus follows the picker in both directions.

The style picker still updates the existing category filter. In the demo photographers directory, choosing Wedding narrowed six results to one, and clearing the style restored the original six. City copy and configuration were outside the edit. The checkout lists Mumbai in the city configuration.

## Checks

- `npx tsc --noEmit`, `npm run lint`, and `npm run build` passed with `NEXT_PUBLIC_DEMO_DATA=1` set in the process environment. The isolated check copy excluded environment files and used cached fonts and a workspace tracing root.
- All six local test scripts passed. The upload script skipped HEIC because the installed Sharp binary cannot encode the fixture. The two SQL checks require a disposable migrated Supabase database, which was unavailable locally.
- Chrome verified the default sentence for all three directories, the selected style for photographers and editors, focus after selecting or clearing a style, and the photographer results before and after filtering. The screenshots use Chrome DevTools `Emulation.setDeviceMetricsOverride` at 390 px with `mobile: true`. Both pages fit the viewport.
- `git diff 60b67c1 --check` passed. The branch advanced to `42511cf` during verification and that commit contains the sentence edit. No Git write commands were run in this session.

## Screenshots

- [No style selected](../../tmp-email-preview/shots-15/directory-any-style-390.png)
- [Wedding selected](../../tmp-email-preview/shots-15/directory-wedding-390.png)
