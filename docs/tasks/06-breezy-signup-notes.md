# Task 06 signup notes

`/start` asks what you do, your name and city, your Instagram or website, your WhatsApp number, your best work, and your starting package price. The verified phone opens or resumes the saved signup. A complete eligible draft goes live and shows a preview, copy link, WhatsApp sharing, QR, and a story image.

Studio picks up the signup answers. Its checklist covers the cover photo, bio, package details, gallery, busy dates, payment split, and CV. The signup uses `/api/auth-phone/*`, `/api/onboarding`, `/api/onboarding/photo/[id]` in demo, and the shared upload routes.

TypeScript, lint, and the demo build passed with bundled fonts. Demo HTTP checks covered noindex, verification, exact cross-device resume, competing saves, watermarked photos, the published showcase and story image, and editor and videographer rules. Unit checks covered presence, handles, and publish requirements. The story test used a Windows fix for the installed Next.js dependency in the isolated test copy.

Browser interaction, real WhatsApp, Supabase, and R2 still need a live check. Task 10 adds duplicate-trial review and the 30-day trial for the first 10 publications.
