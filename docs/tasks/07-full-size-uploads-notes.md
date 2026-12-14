# Task 07 handoff

Studio and `/start` send original JPEG, PNG, WebP and HEIC files up to 40 MB. Files from 3 MB use signed, rate-limited `POST /api/upload/sign`, a private storage PUT with byte progress and one retry, then `POST /api/upload/finish`. Finish checks ownership, reads the original and publishes the processed WebP. Smaller files still use `POST /api/upload`. The brief success screen already opens the client thread. Contact details stay masked until acceptance.

TypeScript, lint and the demo build passed with installed Next.js 14.2.35 and bundled fonts. The registry and Google Fonts were blocked, so the pinned Next.js 15.5.29 build remains unverified. Fake-storage route tests, browser-helper tests, the 6000×4000 JPEG pipeline and local signup and brief smoke checks passed. The local encoder could not generate HEIC. Live R2 and Supabase were unverified.

For Gautam, add private-bucket CORS for R2 or apply migration `00029` and check the Supabase project limit. Supabase controls its two-hour PUT expiry. R2 expires after ten minutes. See [DEPLOY.md](../DEPLOY.md).
