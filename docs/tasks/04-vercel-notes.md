# Task 04 Vercel notes

- Vercel targets Mumbai (`bom1`). The upload route uses Node.js with a 30-second limit. The lockfile already carries the Linux x64 sharp and libvips binaries. Next traces the bundled JetBrains Mono font and its OFL license, and loads the HEIC decoder through Node.
- Studio and onboarding share a 4 MB upload cap. The browser shrinks larger photos it can open. Unreadable oversized photos, HTTP 413 and non-JSON responses show the same iPhone and smaller-copy guidance. Private storage keeps the file received by the server, which can be the resized copy.
- TypeScript, lint and the demo build passed in an isolated copy with installed Next.js 14.2.35, equivalent tracing settings and checked-in font substitutes. The upload trace included sharp, the HEIC decoder, the font and its license. The locked Next.js 15.5.29 install and build were blocked by registry access.
- `node scripts/test-upload.cjs` passed rotated JPEG, PNG, WebP, bundled-font rendering, compression and upload error checks. The watermark was legible in the rendered image. A HEIC decode test remains open because the local sharp binary lacks an HEVC encoder and fixture downloads were blocked.
- Before deploying, choose Supabase Storage or R2 and confirm the production domain. See [deployment steps](../DEPLOY.md).
