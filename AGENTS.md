# AGENTS.md — instructions for AI coding tools

Read **DESIGN.md** before touching any UI. It is the source of truth for colours, type, radius, motion and copy.

- Stack: Next.js 14 App Router, Tailwind, shadcn-style components in `components/ui`, Supabase, `motion/react`.
- Use tokens: Tailwind colours `ink/paper/amber/grease/line`, `lib/motion.ts` springs/durations. No new accents, no radius >4px, no glows/glass/heavy shadows.
- Copy: "photographers" (never "shooters"). Internal identifiers like `shootersOnly` / `ServiceMode "shoot"` stay.
- Price model: packages only; show one "Starts from ₹X" (`lib/pricing.ts#startsFrom`).
- Config lives in `lib/plans.ts`, `lib/portfolio-rules.ts`, `lib/categories.ts`, `lib/budget.ts`, `lib/payment-split.ts`. Change numbers there, not in components.
- Sample data only when `NEXT_PUBLIC_DEMO_DATA=1` (`lib/demo.ts`).
- Schema changes go in a new numbered file in `supabase/migrations/`; never edit applied migrations.
- Never commit secrets; `.env*` values are never printed or logged.
- Before finishing: `npx tsc --noEmit && npm run lint && npm run build`.
