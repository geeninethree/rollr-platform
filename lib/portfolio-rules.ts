/**
 * Upload rules per specialty. Drives onboarding ("Add 10 photos from one
 * wedding" + live counter) and the publish check. Numbers are deliberately
 * small enough to finish on a phone in one sitting, big enough that a client
 * can judge consistency across one real event.
 */
import type { ShootMedium } from "@/lib/types";

export type WorkKind = "photo" | "clip" | "before_after" | "reel_link" | "film_link";

export type PortfolioRule = {
  id: string;
  /** Who picks this in onboarding. */
  role: "photographer" | "videographer" | "editor";
  label: string;
  /** Maps to directory categories / edit specialties for filters. */
  categories: string[];
  min: number;
  max: number;
  kind: WorkKind;
  /** Must all come from one event (single wedding, single shoot). */
  singleEvent: boolean;
  /** Extra link requirement, e.g. one full film. */
  linkMin?: { kind: "film_link" | "reel_link" | "gallery_link"; count: number; label: string };
  /** The one-line instruction shown on the upload step. */
  instruction: string;
};

export const PORTFOLIO_RULES: PortfolioRule[] = [
  {
    id: "wedding_photo",
    role: "photographer",
    label: "Weddings",
    categories: ["Wedding"],
    min: 10,
    max: 20,
    kind: "photo",
    singleEvent: true,
    instruction: "Add 10 photos from one wedding.",
  },
  {
    id: "prewedding_photo",
    role: "photographer",
    label: "Pre-wedding & couples",
    categories: ["Wedding", "Personal Events"],
    min: 8,
    max: 16,
    kind: "photo",
    singleEvent: true,
    instruction: "Add 8 photos from one couple shoot.",
  },
  {
    id: "fashion_photo",
    role: "photographer",
    label: "Models, portfolios & fashion",
    categories: ["Fashion"],
    min: 5,
    max: 15,
    kind: "photo",
    singleEvent: false,
    instruction: "Add your 5 strongest frames.",
  },
  {
    id: "events_photo",
    role: "photographer",
    label: "Corporate, parties & nightlife",
    categories: ["Corporate", "Nightclub", "Concert", "Personal Events"],
    min: 8,
    max: 16,
    kind: "photo",
    singleEvent: true,
    instruction: "Add 8 photos from one event.",
  },
  {
    id: "product_photo",
    role: "photographer",
    label: "Product & food",
    categories: ["Product"],
    min: 6,
    max: 15,
    kind: "photo",
    singleEvent: false,
    instruction: "Add 6 product shots.",
  },
  {
    id: "realestate_photo",
    role: "photographer",
    label: "Real estate & interiors",
    categories: ["Real Estate"],
    min: 6,
    max: 15,
    kind: "photo",
    singleEvent: true,
    instruction: "Add 6 photos from one property.",
  },
  {
    id: "video",
    role: "videographer",
    label: "Films & event video",
    categories: ["Wedding", "Corporate", "Concert", "Real Estate", "Personal Events"],
    min: 3,
    max: 8,
    kind: "clip",
    singleEvent: false,
    linkMin: { kind: "film_link", count: 1, label: "one full film or reel link" },
    instruction: "Add 3 short clips and link one full film.",
  },
  {
    id: "edit",
    role: "editor",
    label: "Editing & colour",
    categories: ["Wedding film", "Reels / vertical", "Colour grade", "Same-day teaser"],
    min: 3,
    max: 10,
    kind: "before_after",
    singleEvent: false,
    instruction: "Add 3 before/after pairs or reels.",
  },
];

export function rulesForRole(role: PortfolioRule["role"]) {
  return PORTFOLIO_RULES.filter((r) => r.role === role);
}

export function ruleById(id: string | undefined | null) {
  return PORTFOLIO_RULES.find((r) => r.id === id);
}

export function roleForMedium(m: ShootMedium | "edit"): PortfolioRule["role"] {
  return m === "edit" ? "editor" : m === "video" ? "videographer" : "photographer";
}

export type RuleProgress = { have: number; need: number; done: boolean; linkDone: boolean };

export function ruleProgress(
  rule: PortfolioRule,
  uploads: number,
  links: number
): RuleProgress {
  const linkDone = !rule.linkMin || links >= rule.linkMin.count;
  return {
    have: uploads,
    need: rule.min,
    done: uploads >= rule.min && linkDone,
    linkDone,
  };
}

export function onboardingWorkProgress(rule: PortfolioRule, photos: number, clips: number, hasFilm: boolean) {
  const count = rule.kind === "photo" ? photos : rule.kind === "clip" ? clips : Math.max(clips, Math.floor(photos / 2));
  return ruleProgress(rule, count, hasFilm ? 1 : 0);
}
