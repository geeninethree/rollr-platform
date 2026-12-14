import { worksForMode } from "@/lib/portfolio";
import type { StudioDraft } from "@/lib/studio";

export type StudioStepId =
  | "about"
  | "photos"
  | "services"
  | "pricing"
  | "portfolio"
  | "review";

export type StudioStep = {
  id: StudioStepId;
  number: number;
  title: string;
  short: string;
  description: string;
};

export const STUDIO_STEPS: StudioStep[] = [
  {
    id: "about",
    number: 1,
    title: "About you",
    short: "About",
    description: "Name, tagline, and a short bio clients will read first.",
  },
  {
    id: "photos",
    number: 2,
    title: "Profile photos",
    short: "Photos",
    description: "Profile photo and cover image for your public listing.",
  },
  {
    id: "services",
    number: 3,
    title: "Services & areas",
    short: "Services",
    description: "What you offer, where you work, and categories.",
  },
  {
    id: "pricing",
    number: 4,
    title: "Packages & pricing",
    short: "Prices",
    description: "Named packages, custom offers, and notes — not just a single number.",
  },
  {
    id: "portfolio",
    number: 5,
    title: "Portfolio work",
    short: "Work",
    description: "At least 3 pieces on ROLLR — feature your best three.",
  },
  {
    id: "review",
    number: 6,
    title: "Links & submit",
    short: "Submit",
    description: "Optional links, then save or submit for review.",
  },
];

/** Per-step validation — returns human messages (empty = step OK). */
export function validateStudioStep(
  stepId: StudioStepId,
  draft: StudioDraft
): string[] {
  const errors: string[] = [];

  switch (stepId) {
    case "about": {
      if (!draft.full_name.trim()) errors.push("Add your name or studio name.");
      if (draft.portfolio_rule_id) break;
      if (!draft.tagline.trim()) {
        errors.push("Add a short tagline (e.g. Wedding films · Bandra).");
      }
      if (draft.bio.trim().length < 40) {
        errors.push(
          `Bio needs at least 40 characters (you have ${draft.bio.trim().length}).`
        );
      }
      break;
    }
    case "photos": {
      if (draft.portfolio_rule_id) break;
      if (!draft.avatar_url.trim()) {
        errors.push("Upload a profile photo.");
      }
      if (!draft.cover_url.trim()) {
        errors.push("Upload a cover image.");
      }
      break;
    }
    case "services": {
      if (draft.service_modes.length === 0) {
        errors.push("Pick at least one service: coverage or editing.");
      }
      if (draft.sub_regions.length === 0 && !draft.portfolio_rule_id) {
        errors.push("Select at least one area you work in.");
      }
      if (draft.categories.length === 0) {
        errors.push("Select at least one category.");
      }
      break;
    }
    case "pricing": {
      const packages = draft.pricing_packages || [];
      if (packages.length === 0) {
        errors.push(
          "Add at least one package (e.g. Wedding full day, Corporate half day)."
        );
        break;
      }
      const unnamed = packages.filter((p) => !p.name.trim());
      if (unnamed.length > 0) {
        errors.push(
          `Name every package (${unnamed.length} still blank — e.g. “Wedding full day”).`
        );
      }
      const named = packages.filter((p) => p.name.trim());
      const hasPriced = named.some((p) => (Number(p.price) || 0) > 0);
      // Directory needs a positive floor for “From ₹…”
      if (named.length > 0 && !hasPriced) {
        errors.push(
          "Set a ₹ price on at least one package so clients see “From ₹…” (others can stay on request)."
        );
      }
      const offersEdit = draft.service_modes.includes("edit");
      const offersShoot = draft.service_modes.includes("shoot");
      // Edit-only: packages default to “shoot” in UI — require edit/both mode
      if (offersEdit && !offersShoot && named.length > 0) {
        const hasEditPkg = named.some(
          (p) => p.mode === "edit" || p.mode === "both"
        );
        if (!hasEditPkg) {
          errors.push(
            "You offer editing only — set package type to “Edit / post” on at least one package."
          );
        }
      }
      break;
    }
    case "portfolio": {
      if (draft.portfolio_rule_id) break;
      if (draft.works.length < 3) {
        errors.push(
          `Add at least 3 portfolio pieces (you have ${draft.works.length}).`
        );
      }
      const featured = draft.works.filter((w) => w.is_featured);
      if (draft.works.length >= 3 && featured.length < 3) {
        errors.push(
          `Mark 3 pieces as Featured (currently ${featured.length}).`
        );
      }
      const claimsShoot = draft.service_modes.includes("shoot");
      const claimsEdit = draft.service_modes.includes("edit");
      if (claimsShoot && worksForMode(draft.works, "shoot").length < 2) {
        errors.push("Add at least 2 shoot/coverage samples.");
      }
      if (claimsEdit && worksForMode(draft.works, "edit").length < 2) {
        errors.push("Add at least 2 edit/post samples.");
      }
      break;
    }
    case "review":
      // Links optional — no hard errors
      break;
  }

  return errors;
}

export function isStepComplete(stepId: StudioStepId, draft: StudioDraft): boolean {
  return validateStudioStep(stepId, draft).length === 0;
}

/** First incomplete required step (for “jump to issue”). */
export function firstIncompleteStep(draft: StudioDraft): StudioStepId {
  for (const step of STUDIO_STEPS) {
    if (step.id === "review") continue;
    if (!isStepComplete(step.id, draft)) return step.id;
  }
  return "review";
}

export function stepIndex(id: StudioStepId): number {
  return STUDIO_STEPS.findIndex((s) => s.id === id);
}

export type StudioNudge = {
  id: "bio" | "cover" | "package" | "gallery" | "busy" | "chapter" | "split";
  message: string;
  action: string;
  step?: StudioStepId;
};

export function studioNudges(draft: StudioDraft): StudioNudge[] {
  const nudges: StudioNudge[] = [];
  if (!draft.bio.trim()) nudges.push({
    id: "bio", message: "Give clients a quick introduction.", action: "Add a bio", step: "about",
  });
  if (!draft.cover_url) nudges.push({
    id: "cover", message: "Pick a photo for the top of your page.", action: "Add a cover", step: "photos",
  });
  if (!draft.pricing_packages.some((item) => item.description?.trim())) nudges.push({
    id: "package", message: "Tell clients what your starting package includes.", action: "Edit packages", step: "pricing",
  });
  if (!draft.event_gallery_url) nudges.push({
    id: "gallery", message: "Show clients one complete event.", action: "Link a gallery",
  });
  if (!draft.busy_dates?.length) nudges.push({
    id: "busy", message: "Mark booked dates so clients know when you’re free.", action: "Mark busy dates",
  });
  if (!draft.cv?.chapters?.length && draft.works.some((work) => work.media_type === "image")) nudges.push({
    id: "chapter", message: "Group photos from a project you’re proud of.", action: "Add a chapter",
  });
  if (!draft.payment_split?.length) nudges.push({
    id: "split", message: "Set when clients should pay each part.", action: "Set payment split",
  });
  return nudges;
}
