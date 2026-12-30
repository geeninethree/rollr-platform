---
version: 2026
name: ROLLR — Contact Sheet
description: >
  A darkroom contact sheet for photographers, videographers and editors in Mumbai and Bengaluru. Near-black canvas,
  the creators' photos supply the colour, condensed uppercase display type, monospace "frame metadata",
  one amber accent. Hairline rules, no glow. Portfolios lead. Creators accept a brief before opening WhatsApp. 0% commission.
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
  display: { family: "Archivo (wdth axis)", wdth: 65–72, weight: 800–900, case: uppercase }
  body:    { family: Archivo, wdth: 100, weight: [400, 500, 600] }
  meta:    { family: JetBrains Mono, size: 12, use: "frame numbers, prices, areas, dates, counts" }
radius: { none: 0, sm: 12px, md: 12px, lg: 12px, xl: 16px, full: 9999px }
spacing: 4px base; major spreads 40px on phones and 56px on desktop
---

> Tokens live in `tailwind.config.ts`, `app/globals.css` (CSS vars) and `lib/motion.ts`.
> Condensed type needs `font-variation-settings: "wdth" 65` for the cover or `"wdth" 72` for other display text — `font-stretch` alone does not apply.

## Rules
1. The photo is the hero. Never put a stock image where a creator's work can go. Sample data only behind `NEXT_PUBLIC_DEMO_DATA=1`.
2. One accent (amber). Red is a mark (circle, dot, strike), never a button.
3. Primary CTA = amber fill, ink text, 12px radius. Secondary = 1px hairline outline. No gradient, glow or shadow buttons.
4. Price appears once per surface: **"Starts from ₹X"**. Packages are the only price model.
5. Cards are not boxes: image + caption under it, separated by whitespace and hairlines.
6. Every number (price, rating, count, date) is set in mono.
7. Mobile uses the bottom tab bar and bottom sheets. On a showcase, “Check availability” sticks after the inline button scrolls behind the header.
8. Subtle film grain (`.bg-noise`, 6% opacity) sits behind the contact sheet.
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
- Plan copy is fixed: **"Listing is free during launch. No card or payment needed."** (`lib/plans.ts`).

## Editorial grid and type

The public canvas is at most 1440px wide. Use 20px phone margins, 24px tablet margins and 48px desktop margins. Desktop spreads use 12 columns and 24px gutters. The desktop home cover uses five columns for copy and seven for the photo, caption and thumbnails, with a 40px gutter. On desktop, the first three directory results use a 6/3/3 spread before the standard three-column grid. Phones use a single-column directory.

| Role | Desktop | 390px phone |
|---|---|---|
| Home cover | 104–132px, weight 900 | 48–62px, weight 900 |
| Profile name | 72–112px, weight 850 | 44–64px, weight 850 |
| Editorial heading | 56–76px, weight 800 | 36–48px, weight 800 |
| Search sentence | 42–60px, weight 780 | 32–38px, weight 780 |
| Body and fields | 16px | 16px |
| Captions and counts | 12px mono | 12px mono |

## Motion

Motion tokens live in `lib/motion.ts` and `app/globals.css`.

- Keep native scroll. The home photo stage has bounded scroll depth and slow image drift. The filmstrip pauses during hover, focus and drag.
- The cover text is readable from the first frame. Its 400ms entrance offsets each line by 55ms.
- A fine pointer scrubs portfolio frames after 110ms. Keep the current photo visible while the next frame decodes, then crossfade over 120ms. Numbered controls and shortlist controls sit outside the creator link.
- The profile lead and chapter photos stay in document flow. One availability button gets a 5px fine-pointer pull. The lightbox keeps keyboard and swipe navigation.
- Reduced motion removes automatic scrolling, decorative transforms and fades. Sheets keep their focus handling.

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
- **Creator tile** uses a 4:5 photo, frame controls when work is available, a separate shortlist button and a caption with one package price.
- **Contact sheet** uses raised ink, an amber frame index and one grease mark.
- **Sentence search** starts with “I need a photographer,” “I need a videographer,” or “I need an editor.” Empty style reads “any style.”
- **Cover caption** identifies Mumbai, Bengaluru and 0% commission.
- **Send-brief sheet**: budget band (warns if below starts-from), date shows "● Free on X" or "Booked on X".
- **Onboarding**: one question per screen, thin amber progress bar, autosave, big tap targets, optional steps skippable.
