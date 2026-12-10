# Image protection: watermark, WebP, private originals

## Approach (planned server pipeline — `lib/media/process.ts`, tech phase)
1. **Upload** goes to a *private* bucket (`originals/`, no public URL; R2 by default, Supabase Storage fallback).
2. A server route runs **sharp**:
   - decodes JPEG/PNG/**HEIC** (iPhone) → auto-rotates via EXIF → strips EXIF/GPS,
   - resizes to max 2048px long edge (plus 640px thumb),
   - composites a small "ROLLR · @handle" mark bottom-right (~3% of width, 35% opacity) plus a faint tiled mark on the 2048px size,
   - encodes **WebP** (q≈80) to the *public* bucket (`public/`).
3. Only the public WebP URLs are stored on the profile; originals are never exposed to the client.
4. Front end: `draggable={false}`, context menu prevented on gallery/lightbox images (`noSave` in showcase), no download links.

## Limits (be honest with creators)
- Anyone can still screenshot or screen-record. Watermarks deter casual reuse and keep credit; they don't prevent copying.
- Right-click/drag blocking is a speed bump only; DevTools/network tab can reach the public WebP.
- HEIC decode needs sharp built with libheif (the prebuilt linux binaries include it; verify on the deploy target — Cloudflare Workers cannot run sharp, so processing runs in a Node route/Vercel function or a queue worker).
- Visible marks are a trade-off with presentation; size/opacity are config, not hard-coded.
- Creators keep their originals; ROLLR never sells or licenses images.

## Status
Implemented (Step 2): `POST /api/upload` → `lib/media/process.ts` (sharp + heic-convert fallback, since sharp's prebuilt libheif can't decode HEVC) → `lib/storage-backend` (R2 default, Supabase fallback; private originals + public watermarked WebP). Avatars are resized/stripped but not watermarked. Studio and onboarding uploads use it.

Env (R2): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BUCKET`, `R2_PRIVATE_BUCKET`, `R2_PUBLIC_BASE_URL`. Set `STORAGE_BACKEND=supabase` to force the fallback (needs migration 00025).
Not done yet: 640px thumbnail, tiled mark, deleting old files when a photo is removed, bundling a font for the watermark on serverless hosts.
