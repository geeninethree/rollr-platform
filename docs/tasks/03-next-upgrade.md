# Task 03: Upgrade to Next.js 15 and fix security advisories

Read AGENTS.md first and obey it (never read .env files, no push, no deploy, no new paid services). The sandbox cannot write `.git`: do NOT commit; leave changes in the working tree.

## Do
1. Upgrade `next` and `eslint-config-next` to the latest stable 15.x that fixes the critical advisory (Next 14.2.x currently flagged). Upgrade `react` / `react-dom` to 19 only if Next 15 requires it for the App Router; update `@types/react*` to match. Check other deps (`motion`, `next-view-transitions`, `@supabase/ssr`, `lucide-react`, `qrcode`) still work with React 19 / Next 15; bump only what is needed.
2. Fix the breaking changes: async `params` / `searchParams` in pages, layouts, route handlers, `generateMetadata`, `opengraph-image`, `sitemap`; async `cookies()` / `headers()` / `draftMode()`; the new fetch/route caching defaults (anything that relied on caching or static behaviour must be explicit); `next/image` and `next/font` changes; middleware changes; `next.config.mjs` options that were renamed. Use the official codemod (`npx @next/codemod@latest upgrade` or the specific codemods) if it works offline-free; otherwise do it by hand.
3. Run `npm audit`, then `npm audit fix` (no `--force` unless the fix is trivial and safe). Report what remains and why.
4. Keep `package-lock.json` consistent (it must install cleanly with `npm ci`).
5. Do not change the design, copy or behaviour.

## Test it yourself (do not leave this to the reviewer)
- `npx tsc --noEmit`, `npm run lint`, `npm run build` with `NEXT_PUBLIC_DEMO_DATA=1` in the process environment. Google Fonts may be blocked in the sandbox: use cached fonts if that is how earlier builds passed, and say so.
- Start the app in demo mode and curl: `/`, `/photographers`, a creator page `/c/aaravmehta`, `/sitemap.xml`, `/robots.txt`, a private page (`/studio`) for noindex, and an OG image. Confirm creator names are in the HTML.

## Deliverable
Write `docs/tasks/03-next-upgrade-notes.md` (under half a page): versions before/after, breaking changes fixed, audit result before/after, check results, anything left.
