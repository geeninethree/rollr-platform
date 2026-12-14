import type { CreatorCardModel, ServiceMode, ShootMedium } from "@/lib/types";

/**
 * ROLLR's three equal client-facing categories.
 * Internally: photographers + videographers are service_mode "shoot"
 * split by shoot_media; editors are service_mode "edit".
 */
export type CategorySlug = "photographers" | "videographers" | "editors";

export type CategoryDef = {
  slug: CategorySlug;
  href: `/${CategorySlug}`;
  label: string;
  singular: string;
  mode: ServiceMode;
  medium?: ShootMedium;
  /** Frame label on the chooser, contact-sheet style. */
  frame: string;
  blurb: string;
  examples: string[];
};

export const DIRECTORY_CATEGORIES: CategoryDef[] = [
  {
    slug: "photographers",
    href: "/photographers",
    label: "Photographers",
    singular: "photographer",
    mode: "shoot",
    medium: "photo",
    frame: "01A",
    blurb: "Weddings, nightlife, fashion, product, real estate.",
    examples: ["wedding", "nightclub", "fashion", "product"],
  },
  {
    slug: "videographers",
    href: "/videographers",
    label: "Videographers",
    singular: "videographer",
    mode: "shoot",
    medium: "video",
    frame: "02A",
    blurb: "Wedding films, event coverage, reels, live music.",
    examples: ["wedding", "concert", "corporate", "real estate"],
  },
  {
    slug: "editors",
    href: "/editors",
    label: "Editors",
    singular: "editor",
    mode: "edit",
    frame: "03A",
    blurb: "Cuts, colour, same-day teasers, reels.",
    examples: ["wedding film", "reels", "colour grade", "same-day teaser"],
  },
];

export function categoryBySlug(slug: string): CategoryDef | undefined {
  return DIRECTORY_CATEGORIES.find((c) => c.slug === slug);
}

const VIDEO_HINT = /\b(film|films|video|videography|cinematic|reel|reels|showreel)\b/i;

/**
 * Normalise shoot_media from the DB. Rows created before the column
 * existed get ["photo"], plus "video" when their tagline/categories
 * clearly describe video work.
 */
export function inferShootMedia(
  raw: string[] | null | undefined,
  categories: string[] = [],
  tagline?: string | null
): ShootMedium[] {
  const clean = (raw ?? []).filter(
    (m): m is ShootMedium => m === "photo" || m === "video"
  );
  if (clean.length) return clean;
  const hay = [tagline ?? "", ...categories].join(" ");
  return VIDEO_HINT.test(hay) ? ["photo", "video"] : ["photo"];
}

export function shootMediaOf(c: CreatorCardModel): ShootMedium[] {
  return c.shoot_media?.length ? c.shoot_media : ["photo"];
}

export function matchesCategory(c: CreatorCardModel, cat: CategoryDef) {
  if (!c.service_modes.includes(cat.mode)) return false;
  if (cat.medium) return shootMediaOf(c).includes(cat.medium);
  return true;
}

export const SHOOT_CATEGORIES = [
  "Wedding",
  "Personal Events",
  "Nightclub",
  "Corporate",
  "Fashion",
  "Real Estate",
  "Concert",
  "Product",
  "Podcasts",
  "Custom",
] as const;

export const EDIT_SPECIALTIES = [
  "Wedding film",
  "Reels / vertical",
  "Colour grade",
  "Corporate highlight",
  "Same-day teaser",
  "Multi-cam edit",
  "Product polish",
] as const;
