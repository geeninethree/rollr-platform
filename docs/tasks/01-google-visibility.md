# Task 01: Google visibility (SEO)

Goal: Google can find and understand ROLLR's public pages. Right now the home/directory is mostly client-rendered and Google sees little. Read AGENTS.md and DESIGN.md first. Follow the rules in AGENTS.md exactly (no .env reads, no push, no deploy).

## Build
1. **Server-rendered directory and category pages.** `/`, `/photographers`, `/videographers`, `/editors` (and any city filter route that exists) must render real HTML for the creator cards (name, role, area, "Starts from" price, link) on the server, crawlable without JS. Keep interactive filters as client components that hydrate on top; the initial server HTML must contain the creators. Use the existing data layer (`lib/directory.ts`) from server components.
2. **Showcase pages** (`/c/[handle]`, also reachable as `/@handle` via the rewrite): server-rendered, with `generateMetadata` (title, description, canonical, openGraph, twitter). Add JSON-LD: `ProfessionalService` (and `Person` for the creator) with name, url, image, areaServed (cities from config), priceRange or offers from `startsFrom`. Add `aggregateRating` ONLY when there are verified reviews (use the existing verified-review logic; never from unverified/demo-less data). Unpublished or unknown handles must return 404 (`notFound()`) with `robots: noindex`.
3. **`lib/cities.ts`**: one config of supported cities (slug, name, state, country). Use it for sitemap and structured data. Do not hard-code Mumbai in layouts; Mumbai is just the first entry.
4. **`app/sitemap.ts`**: home, the three category pages, city pages if they exist, and every published creator showcase URL. **`app/robots.ts`**: allow public pages; disallow `/api/`, `/studio`, `/admin`, `/my-briefs`, `/s/`, `/q/`, `/r/`, `/review/`, `/signup`, `/start`, auth/onboarding/dashboard routes; point at the sitemap.
5. **noindex** (`robots: { index: false, follow: false }`) on private pages: auth, signup, start, onboarding, studio/dashboard, admin, my-briefs, shortlist (`/s/[payload]`), brief/quote/review token pages (`/q`, `/r`, `/review`), invoices, quotes, rate-cards and tools pages. Prefer one `layout.tsx` per private route group where possible.
6. **PNG Open Graph images** for showcase pages and the three category pages using `next/og` `ImageResponse` (reuse `lib/og.tsx` if it fits). Must be PNG, 1200x630, in Contact Sheet style, no external image fetch that can fail the build.
7. **`metadataBase`** in the root layout from `NEXT_PUBLIC_SITE_URL` with a safe fallback (`https://rollr.in`), set a sensible default title template and description. Do not read env files; just read `process.env`.
8. Add `docs/ENV.md` listing any env var names you rely on (names only).

## Copy
"photographers", never "shooters". Short, plain, human. Page titles like "Aarav Mehta, wedding photographer in Mumbai | ROLLR".

## Acceptance
- `npx tsc --noEmit`, `npm run lint`, `npm run build` all pass (set `NEXT_PUBLIC_DEMO_DATA=1` in the process environment).
- With the app running in demo mode: `curl` of a showcase page includes the creator's name in the HTML; `curl` of `/photographers` includes creator card names in the HTML; `/sitemap.xml` and `/robots.txt` are valid; a private page (e.g. `/studio`) has noindex.
- Commit in logical commits on the current branch. Do not push.
