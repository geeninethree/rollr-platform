# Task 07: Full-size uploads (direct to storage)

Read AGENTS.md and DESIGN.md first and obey them (never read .env files, no push, no deploy, no accounts, no paid services). The sandbox cannot write `.git`: do NOT commit; leave changes in the working tree. Contact Sheet design, plain copy, "photographers" never "shooters".

Gautam's decisions:
1. **Upload originals at full size; server resizes and watermarks.** Remove the browser-side compression that shrinks photos before upload. Because Vercel functions reject bodies over ~4.5 MB, big files must go **direct to storage with a signed upload URL**, then the server processes them:
   - `POST /api/upload/sign` (signed-in only, rate limited): validates kind and declared size/type (JPEG/PNG/WebP/HEIC, max 40 MB), returns a short-lived signed PUT URL for a PRIVATE original path (`{userId}/...`) on the active storage backend (R2 presigned PUT via aws4fetch, or Supabase signed upload URL), plus an upload id.
   - The browser PUTs the original straight to that URL (show real progress; retry once on failure).
   - `POST /api/upload/finish` (signed-in only): reads the original back from private storage, runs the existing `processImage` pipeline (auto-rotate, strip GPS, max 2400px, WebP q80, watermark "ROLLR · @handle", handle from the DB), writes the public derivative, returns the public URL. Verify the path belongs to the caller. Delete nothing from the private original.
   - Small files (under ~3 MB) may keep using the existing single-request `/api/upload` as the fast path; keep it working.
   - Extend `lib/storage-backend` with `createSignedUpload(path, contentType)` and `getPrivate(path)` for both R2 and Supabase backends. Document any R2 CORS rule the bucket needs (PUT from the site origin) in `docs/DEPLOY.md` (create it if missing; short and plain).
   - Keep the 413/friendly-error handling if task 04 added it; make errors plain and short.
2. **In-app brief chat goes live at launch.** If the brief thread UI from task 05 exists on this branch, make sure it is not hidden behind any "coming soon" flag or removed link (e.g. the missing thread link on the brief-sent success screen should now point to the client's thread). Keep masking of contact details until accept.

## Test it yourself
`npx tsc --noEmit`, `npm run lint`, `npm run build` with `NEXT_PUBLIC_DEMO_DATA=1` in the process env (cached fonts are fine if Google Fonts is blocked; say so). Unit-style checks for the sign/finish routes with a fake backend (path ownership, size/type rejection, unsigned/other-user access denied). Image pipeline test with a large synthetic JPEG (e.g. 6000x4000) and a HEIC if you can make one. The creator sign-up (`/start`, task 06) must keep working through the shared `uploadCreatorImage` helper.

## Deliverable
`docs/tasks/07-full-size-uploads-notes.md` (under half a page): what changed, routes, check results, what could not be verified (live R2/Supabase), decisions for Gautam.

