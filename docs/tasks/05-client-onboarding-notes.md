# Task 05 · Client signup and brief threads

- The Send brief sheet and `/my-briefs` use name and WhatsApp verification. The verified cookie lets returning clients skip signup. Clients open a thread at `/my-briefs/[id]` and listing owners reply from `/inbox`.
- `/api/auth-phone/{start,status,demo-verify}` handles verification. `/api/briefs` creates and lists briefs, and `/api/briefs/[id]` handles messages and decisions. The server masks phone numbers and emails, limits messages, and shares each WhatsApp link after acceptance. Messaging closes on acceptance or decline.
- For Gautam, apply migration `00027` with these changes. It closes the legacy direct thread routes. Creators with no number on their private profile enter one when accepting. The demo inbox uses the same verified browser to play both roles and keeps briefs in memory.
- TypeScript, lint and build passed in an isolated demo copy using installed Next.js 14.2.35 and bundled fonts. Google Fonts was blocked and the locked Next.js 15.5.29 package was unavailable locally. Curl verified session reuse, reply masking, limits, ownership, both hand-offs and `noindex`. Chrome passed the flow at 360px with reduced motion. The showcase logged React hydration warnings during that run.
- Live Supabase, migration execution, Turnstile and the Meta webhook remain unverified.
