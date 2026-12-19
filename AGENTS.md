# AGENTS.md — instructions for AI coding tools

Read **DESIGN.md** before touching any UI. It is the source of truth for colours, type, radius, motion and copy.

- Stack: Next.js 15 App Router, Tailwind, shadcn-style components in `components/ui`, Supabase, `motion/react`.
- Use tokens: Tailwind colours `ink/paper/amber/grease/line`, `lib/motion.ts` springs/durations. No new accents, 12px controls, 16px media and panels, pill chips, no glows/glass/heavy shadows.
- Copy: "photographers" (never "shooters"). Internal identifiers like `shootersOnly` / `ServiceMode "shoot"` stay.
- Price model: packages only; show one "Starts from ₹X" (`lib/pricing.ts#startsFrom`).
- Config lives in `lib/plans.ts`, `lib/portfolio-rules.ts`, `lib/categories.ts`, `lib/budget.ts`, `lib/payment-split.ts`. Change numbers there, not in components.
- Sample data only when `NEXT_PUBLIC_DEMO_DATA=1` (`lib/demo.ts`).
- Schema changes go in a new numbered file in `supabase/migrations/`; never edit applied migrations.
- Never commit secrets; `.env*` values are never printed or logged.
- Before finishing: `npx tsc --noEmit && npm run lint && npm run build`.

## Rules for coding agents
- Never open, read, print or edit any `.env*` file (`.env`, `.env.local`, `.env.example`, ...). If you need a new variable, document its name in `docs/ENV.md`; never include values.
- Never `git push`, never deploy, never create accounts or sign up for services, never touch `main`. Commit only on the branch you are on, in small logical commits.
- No new paid services or paid plans. Free tiers only; prefer what is already in the stack.
- Copy: say "photographers", never "shooters". Plain, human, short. No jargon, no "AI speak". Keep internal identifiers such as `shootPrice`, `shootersOnly`, `ServiceMode "shoot"`.
- Design: follow DESIGN.md (Contact Sheet). Cities come from config (`lib/cities.ts`), never hard-coded into layouts or themed around one city.
- Run `npx tsc --noEmit`, `npm run lint` and `npm run build` (with `NEXT_PUBLIC_DEMO_DATA=1` set in the process environment only) before you finish. Fix what you break.
- Do not commit `package-lock.json` changes unless you changed dependencies on purpose.
