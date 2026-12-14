# Task 02 review notes

## What I fixed

- **Privacy and data access.** Migration `00026` routes brief creation through the API, limits creator updates to inbox and review actions, protects review emails and profile privileges, and makes new storage writes go through the upload pipeline. Public creator data excludes contact fields.
- **Briefs and notifications.** Added server-side consent and input checks, matched budgets to the requested service, and reset the verification challenge for retries. Waitlist emails use the saved signup once. Listing emails check the saved status. Phone verification expires and demo verification runs only in a standalone demo.
- **Uploads and sharing.** Bounded multipart uploads before decoding and added cleanup if public storage fails. Story images use approved photo sources and fall back to a text card. Shortlists keep older UUID links working.
- **Contact Sheet flows.** Added keyboard focus handling for sheets and lightboxes, improved mobile tap targets, and made onboarding hand off to Studio. Home listings are selected on the server, QR generation loads on demand, and city and category options come from config.

## What I left alone and why

Studio remains the route for submitting a listing for review. The onboarding draft stays on the device. Existing private document links keep their current purpose and access model.

## Things Gautam should decide

- Whether to carry onboarding drafts into Studio, and whether to launch client brief threads. The success screen no longer links to the missing thread page.
- Whether to send original Studio files before browser compression and support WebP photos in story images. Confirm the Turnstile keys and storage settings before applying `00026`.

## Check results

TypeScript, lint and the demo production build passed in an isolated copy without env files. The sandbox blocked Google Fonts, so the build used the same fonts from the local cache. Demo curl checks passed for the main routes, metadata, PNGs, brief submission and phone verification. A synthetic JPEG passed rotation, resize, EXIF removal and WebP checks. Browser access was blocked, so 360px and 390px interactions remain unverified. Live Supabase, storage, email, WhatsApp and HEIC were outside these checks.
