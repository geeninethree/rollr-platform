---
version: build-1
name: ROLLR — Contact Sheet
description: >
  A darkroom contact sheet for Mumbai's photographers, videographers and editors. Near-black canvas,
  the creators' photos supply the colour, condensed uppercase display type, monospace "frame metadata",
  one amber accent. Hairline rules, no glow. Portfolio first, WhatsApp-direct, 0% commission.
colors:
  ink: "#0b0b0a"        # page (hsl 60 4% 4%)
  ink-2: "#14130f"      # raised surface: sheets, contact-sheet backing
  line: "#2a2621"       # hairlines
  paper: "#efebe3"      # text
  paper-dim: "#a39b8d"  # secondary text (≥4.5:1 on ink)
  amber: "#ffb000"      # the ONE accent: primary CTA fill, selected state, prices, frame labels
  grease: "#e0301e"     # grease-pencil red: circled picks, busy dates, errors. Never a button.
  whatsapp: "#25d366"   # only on "Open WhatsApp" / "Send on WhatsApp"
typography:
  display: { family: "Archivo (wdth axis)", wdth: 62–75, weight: 800–900, case: uppercase }
  body:    { family: Archivo, wdth: 100, weight: [400, 500, 600] }
  meta:    { family: JetBrains Mono, size: 10–13, use: "frame numbers, prices, areas, dates, counts" }
radius: { none: 0, sm: 12px, md: 12px, lg: 14px, xl: 16px, full: 9999px }
spacing: 4px base; section gaps 40 / 56 / 96
---

> Tokens live in `tailwind.config.ts`, `app/globals.css` (CSS vars) and `lib/motion.ts`.
> Condensed type needs `font-variation-settings: "wdth" 62|75` — `font-stretch` alone does not apply.

## Rules
1. The photo is the hero. Never put a stock image where a creator's work can go. Sample data only behind `NEXT_PUBLIC_DEMO_DATA=1`.
2. One accent (amber). Red is a mark (circle, dot, strike), never a button.
3. Primary CTA = amber fill, ink text, 12px radius. Secondary = 1px hairline outline. No gradient, glow or shadow buttons.
4. Price appears once per surface: **"Starts from ₹X"**. Packages are the only price model.
5. Cards are not boxes: image + caption under it, separated by whitespace and hairlines.
6. Every number (price, rating, count, date) is set in mono.
7. Mobile first: bottom tab bar, sticky "Check availability" on showcase pages, bottom sheets (drag to dismiss).
8. Subtle film grain (`.bg-noise`, 6% opacity) is the only texture.
9. Use 12px corners on input boxes, 16px corners on photo cards and signup and brief panels, and pill shapes on small labels and filter chips.

## Avoid ("generic AI look")
- Radial-gradient haze backgrounds, glassmorphism/backdrop-blur panels, glows, heavy drop shadows.
- Nested cards, gradient text, emoji bullets.
- Purple/indigo/teal accents; more than one accent.
- Letter-spaced uppercase overlines in the body sans (labels go in mono).
- Icon-in-a-circle feature grids, "✨" copy, three-column "How it works" with stock icons.
- Bouncy springs, parallax on everything, animating width/height/top/left.

## Voice & terminology
- Say **photographers**, never "shooters" (user-facing copy, metadata, emails, alt text). "Videographers" and "editors" are unchanged.
- Internal identifiers stay as-is and are NOT user-facing: `shootersOnly`, `ServiceMode "shoot"`, `hasService(c,"shoot")`, `shootPrice`, `shoot_media`, `inferShootMedia`.
- Plain, short, Mumbai-direct. "Send brief", "Check availability", "Free this weekend", "Booked through ROLLR".
- Money in words where it matters: "₹7,500 to confirm the date", not "30% advance".
- Plan copy is fixed: **"Free for 15 days. No card needed."** (`lib/plans.ts`).

## Motion (lib/motion.ts)
Apple-like: critically damped springs, opacity + small transforms only, 60fps.

| Token | Value | Use |
|---|---|---|
| `spring.snappy` | stiffness 380, damping 32 | chips, layoutId highlights, cards |
| `spring.sheet` | stiffness 320, damping 34 | sheets, dialogs |
| `spring.press` | stiffness 400, damping 30, mass 0.8 | press feedback |
| `duration.fast/base/slow` | 200 / 300 / 450 ms | fades, reveals |
| `ease.out` | cubic-bezier(.25,.1,.25,1) | reveals |
| `ease.sheet` | cubic-bezier(.32,.72,0,1) | sheet open/close |
| `ease.outExpo` | cubic-bezier(.16,1,.3,1) | tailwind `ease-out-expo` |
| `pressScale` | 0.97 | every pressable (`.pressable`, `whileTap`) |
| `reveal` | opacity 0→1, y 16→0, blur 6px→0 | scroll reveals |

Patterns: sliding highlight (`layoutId`) for chooser, category tabs, nav underline, brief-type chips;
sticky scroll story on home (`useScroll`/`useTransform`); cross-route shared photo via View Transitions
(`view-transition-name: creator-photo-{id}`); bottom sheet drags down to dismiss (>120px or >600px/s).
CSS vars `--duration-fast|med|slow`, `--ease-apple` mirror the tokens.

**Reduced motion:** `useReducedMotion()` disables transforms/parallax/pinning; reveals become instant;
ticker stops; view-transitions are 0ms (globals.css media block).

### Showcase exceptions (`/@handle` only)
The showcase is the one "high-motion" surface, a link-in-bio CV. Allowed there and nowhere else:
pinned hero that scales 1→0.72 into the gallery (190svh), staggered headline, gentle parallax on chapter photos
(±40px), counters, a magnetic CTA (≤12px pull), shared-element lightbox with swipe and drag-down dismiss,
timeline line drawing on scroll. All fall back to static under reduced motion.

## Portfolio rules (lib/portfolio-rules.ts) — required to publish
| Specialty | Minimum |
|---|---|
| Weddings (photo) | 10 photos from **one** wedding |
| Pre-wedding & couples | 8 photos |
| Models, portfolios & fashion | 5 photos |
| Corporate, parties & nightlife | 8 photos |
| Product & food | 6 photos |
| Real estate & interiors | 6 photos |
| Films & event video | 3 clips + 1 full film/reel link |
| Editing & colour | 3 before/after pairs or reels |

Also required to publish from signup: an Instagram profile **or** website, verified WhatsApp, and a starting package price. A full event gallery can be added in Studio.

## Components
- **Creator tile**: 4:5 photo, hover/press flips through up to 4 frames (700ms), frame label "01A", heart overlay, caption: NAME · Starts from ₹ (mono) · area.
- **Contact sheet**: 3×3 frames on ink-2, amber frame numbers, one frame circled in grease red, tilted 4°.
- **Sentence search**: "I need a [kind] [category] in [area] for [budget]" + "Free this weekend" toggle.
- **Area ticker**: condensed areas, red dot separators, slow marquee.
- **Send-brief sheet**: budget band (warns if below starts-from), date shows "● Free on X" or "Booked on X".
- **Onboarding**: one question per screen, thin amber progress bar, autosave, big tap targets, optional steps skippable.
