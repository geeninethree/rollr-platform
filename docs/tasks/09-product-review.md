# Task 09: Product, economics, pricing and GTM review + loophole hunt

Read AGENTS.md, DESIGN.md, the notes in docs/tasks (01-08), the migrations in supabase/migrations, and the pricing/trial code (lib/plans.ts and anything it touches). Never read any .env* file. Do not commit (the sandbox cannot write .git); leave changes in the working tree. Do not push or deploy. Say "photographers", never "shooters". Plain, simple words, no jargon.

Gautam wants the product to make sense, and cares most about **economics, pricing and go-to-market**.

## 1. Economics, pricing and GTM (main focus)
- Does a flat 15-day free trial then ₹299/month for creators, zero commission, free for clients, make sense for Mumbai / India photographers, videographers and editors? Reason from how often event creators get bookings and what one booking is worth.
- Unit economics on free tiers: Supabase, Vercel, storage (R2/Supabase), WhatsApp / Meta message costs, Razorpay fees (about 2% + GST). Use published list prices you know; say when a number is an estimate.
- Break-even creator count: how many paying creators cover the monthly running cost, and what changes when the free tiers run out.
- Sensible price points: ₹299/month, annual plan, founding-member deals, city-by-city pricing. Give a recommendation with reasoning.
- Getting the first 50-100 creators and the first clients: supply-first cold start, Instagram outreach, referrals, city rollout driven by config (lib/cities.ts).
- What to measure (creator sign-ups, published listings, briefs sent, briefs accepted, conversion to paid, churn).
- Do NOT change prices or business rules in code. Write each suggestion as a decision for Gautam.

## 2. Does the product make sense end to end?
Walk through the creator journey: sign-up, Studio, trial, paying, briefs, accept, WhatsApp hand-off, reviews. Then the client journey: browse, brief, chat, booking. List confusing steps, dead ends, missing states (empty, error, loading, expired, unpublished), and anything that does not add up.

## 3. Loopholes and abuse
Look for holes like the earlier one, where creators could ignore briefs to stay free. Check at least:
- signing up again with a new number to get another free trial;
- sharing phone numbers, Instagram handles or emails inside the brief chat before accept, to dodge masking (spelled-out digits, spaces, emoji numbers, "insta: name", links);
- fake or self reviews, reviews without a real booking;
- uploading other people's photos;
- brief spam, or scraping creator contact details;
- lapsed or unpublished creators still reachable through old links, shortlist links, share images or the sitemap;
- budget / "starts from" gaming;
- misuse of the admin "mark as paid" option;
- trial dates that can be reset or extended from the client side.
Fix clear-cut code holes that need no business decision, and add a check or test for each fix. List the rest with a suggested fix and mark them as needing a decision.

## 4. Deliverable
Write docs/tasks/09-product-review-notes.md. Start with a short plain-English summary (under 10 lines). Then sections: Economics & pricing, GTM, Product sense, Loopholes (fixed / needs decision). Rank items in each section by impact. Keep it readable for a non-engineer.

## Checks
If you changed any code, run `npx tsc --noEmit`, `npm run lint` and `npm run build` with NEXT_PUBLIC_DEMO_DATA=1 in the process environment, and fix anything you broke. If you changed nothing, say so.
