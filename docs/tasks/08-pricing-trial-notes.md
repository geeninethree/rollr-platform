# Task 08 · Listing trial

- The 15-day trial starts at first publication, then listing access costs ₹299 a month. Migration `00028` follows `00027`, keeps known publication dates, and starts the trial at migration time for already-published listings missing a date. Republishing keeps the original deadline.
- Expired unpaid showcases stay open by direct link with `noindex` and bookings paused. Admin → Listing payments records paid-through access. A future verified Razorpay webhook can call `record_creator_payment` with the provider’s paid-through timestamp. Studio’s payment button is a placeholder.
- TypeScript, lint and the demo production build passed in an isolated copy with bundled fonts and cached Next.js 14.2.35. Registry access blocked verification with locked 15.5.29. Curl checks covered home, directory, sitemap, showcase CTAs and robots metadata, the legacy redirect, and brief responses (expired 409, active 200). Search and day 14, 15, 16 and paid-expiry checks passed.
- Live Supabase verification was unavailable. The existing migration `00022` references a creator `updated_at` column absent from the preceding checked-in schema, which can block a fresh migration run.
