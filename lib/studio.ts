/**
 * Studio draft shape + helpers (used with Supabase creator listings).
 */

import {
  computeQualityScore,
  normalizeExternalUrl,
} from "@/lib/portfolio";
import {
  categoryPricesFromPackages,
  minCategoryPrice,
  minPackagePrice,
  packagesFromCategoryPrices,
  startsFrom,
  type PricingPackage,
} from "@/lib/pricing";
import type {
  CreatorCardModel,
  ExternalLinks,
  ListingStatus,
  PortfolioItem,
  ServiceMode,
} from "@/lib/types";
import { CITIES } from "@/lib/cities";
import {
  onboardingGuide, onboardingHandle, onboardingPrice, onboardingRules, parsePresence,
  workLinks, type OnboardingDraft,
} from "@/lib/onboarding";
import { instagramUrl, parseWorkLink } from "@/lib/links";
import type { SplitPart } from "@/lib/payment-split";
import type { CreatorCV, ShootMedium } from "@/lib/types";

export type StudioDraft = {
  cities?: string[];
  handle?: string;
  shoot_media?: ShootMedium[];
  portfolio_rule_id?: string;
  event_gallery_url?: string;
  cv?: CreatorCV;
  payment_split?: SplitPart[];
  busy_dates?: string[];
  availability_confirmed_at?: string | null;
  full_name: string;
  tagline: string;
  bio: string;
  avatar_url: string;
  cover_url: string;
  /** Min package floor — directory "From ₹…" */
  starting_price: number;
  edit_starting_price: number;
  /**
   * Derived from packages (and legacy). Prefer pricing_packages.
   * Kept for directory cards / filters.
   */
  category_prices: Record<string, number>;
  /** Named packages (primary pricing UX) */
  pricing_packages: PricingPackage[];
  /** Deposit, travel, what's included notes */
  pricing_notes: string;
  sub_regions: string[];
  categories: string[];
  service_modes: ServiceMode[];
  links: ExternalLinks;
  works: PortfolioItem[];
  listing_status: ListingStatus;
  updated_at: string;
};

export function emptyStudioDraft(): StudioDraft {
  const categories = ["Wedding"];
  const pricing_packages = packagesFromCategoryPrices(categories, {}, "shoot");
  const category_prices = categoryPricesFromPackages(
    pricing_packages,
    categories
  );
  return {
    full_name: "",
    tagline: "",
    bio: "",
    avatar_url: "",
    cover_url: "",
    starting_price:
      minPackagePrice(pricing_packages) || minCategoryPrice(category_prices),
    edit_starting_price: 5000,
    category_prices,
    pricing_packages,
    pricing_notes: "",
    sub_regions: ["Bandra"],
    categories,
    service_modes: ["shoot"],
    links: {
      portfolio_url: "",
      instagram_url: "",
      showreel_url: "",
    },
    works: [],
    listing_status: "draft",
    updated_at: new Date().toISOString(),
  };
}

/**
 * Recompute directory floors from packages.
 * Important: empty array stays empty (do not re-seed) so “delete all” works.
 * Pass seedIfEmpty only when loading legacy listings.
 */
export function withSyncedPricing(
  draft: Pick<
    StudioDraft,
    "categories" | "pricing_packages" | "category_prices" | "starting_price"
  > &
    Partial<StudioDraft>,
  opts?: { seedIfEmpty?: boolean }
): Pick<
  StudioDraft,
  "pricing_packages" | "category_prices" | "starting_price" | "edit_starting_price"
> {
  let packages = Array.isArray(draft.pricing_packages)
    ? draft.pricing_packages
    : [];
  if (packages.length === 0 && opts?.seedIfEmpty) {
    packages = packagesFromCategoryPrices(
      draft.categories,
      draft.category_prices || {},
      "shoot"
    );
  }
  const category_prices = categoryPricesFromPackages(
    packages,
    draft.categories
  );
  const fromPrice =
    startsFrom(packages, "shoot", { categories: draft.categories });
  const editFloor =
    startsFrom(packages, "edit");
  return {
    pricing_packages: packages,
    category_prices,
    starting_price: fromPrice,
    edit_starting_price: editFloor,
  };
}

export function draftToCreator(draft: StudioDraft): CreatorCardModel {
  const links: ExternalLinks = {
    portfolio_url: normalizeExternalUrl(draft.links.portfolio_url ?? "") || null,
    instagram_url: normalizeExternalUrl(draft.links.instagram_url ?? "") || null,
    showreel_url: normalizeExternalUrl(draft.links.showreel_url ?? "") || null,
  };

  const synced = withSyncedPricing(draft);
  const fromPrice = synced.starting_price;

  const base: CreatorCardModel = {
    id: "studio-draft",
    profile_id: "studio-draft",
    full_name: draft.full_name || "Your name",
    // Keep empty when missing so quality checklist requires a real upload
    avatar_url: draft.avatar_url || "",
    bio: draft.bio || null,
    starting_price: fromPrice,
    cities: draft.cities ?? [CITIES[0].name],
    sub_regions: draft.sub_regions,
    categories: draft.categories,
    edit_specialties: synced.pricing_packages.flatMap((pkg) => pkg.mode === "edit" && pkg.category ? [pkg.category] : []),
    is_featured: draft.listing_status === "published",
    sub_status: "inactive",
    cover_url: draft.cover_url || "",
    portfolio: draft.works.filter((w) => w.role !== "edit").map((w) => w.url),
    tagline: draft.tagline || "Your tagline",
    rating: 0,
    review_count: 0,
    response_label: "Usually replies within a day",
    service_modes: draft.service_modes,
    shoot_media: draft.shoot_media,
    busy_dates: draft.busy_dates,
    availability_confirmed_at: draft.availability_confirmed_at,
    handle: draft.handle,
    portfolio_rule_id: draft.portfolio_rule_id,
    edit_starting_price: synced.edit_starting_price,
    edit_portfolio: draft.works
      .filter((w) => w.role === "edit" || w.role === "both")
      .map((w) => w.url),
    works: draft.works,
    links,
    listing_status: draft.listing_status,
    quality_score: 0,
    category_prices: synced.category_prices,
    pricing_packages: synced.pricing_packages,
    pricing_notes: draft.pricing_notes || "",
  };
  return { ...base, quality_score: computeQualityScore(base) };
}

export function onboardingToStudio(draft: OnboardingDraft): StudioDraft {
  const rules = onboardingRules(draft);
  const [rule] = rules;
  const presence = parsePresence(draft.presence);
  const price = onboardingPrice(draft.price);
  const categories = Array.from(new Set(rules.flatMap((item) => item.categories)));
  const mode = rule?.role === "editor" ? "edit" : "shoot";
  const shootMedia: ShootMedium[] = [];
  if (draft.roles.includes("photographer")) shootMedia.push("photo");
  if (draft.roles.includes("videographer")) shootMedia.push("video");
  const serviceModes: ServiceMode[] = shootMedia.length ? ["shoot"] : [];
  if (draft.roles.includes("editor")) serviceModes.push("edit");
  const samples = [
    ...draft.photos.map(({ url }, index): PortfolioItem => ({
      id: `start-photo-${index}`, url, media_type: "image", role: mode,
      sort_order: index, is_featured: index < 3, category: categories[0],
      ...(mode === "edit" && { title: index % 2 === 0 ? "Before" : "After" }),
    })),
    ...workLinks(draft.clips).map((url, index): PortfolioItem => ({
      id: `start-clip-${index}`, url: "", video_url: url, media_type: "video", role: mode,
      sort_order: draft.photos.length + index, is_featured: false,
      title: `${mode === "edit" ? "Reel" : "Clip"} ${index + 1}`,
    })),
  ];
  return {
    ...emptyStudioDraft(),
    full_name: draft.name.trim(),
    busy_dates: draft.busyDates,
    cities: [draft.city],
    handle: onboardingHandle(draft),
    sub_regions: draft.area ? [draft.area] : [],
    categories,
    service_modes: serviceModes,
    shoot_media: shootMedia.length ? shootMedia : undefined,
    portfolio_rule_id: rule?.id,
    starting_price: price,
    edit_starting_price: mode === "edit" ? price : 0,
    category_prices: {},
    pricing_packages: price && rule ? [{
      id: "start-package", name: `${rule.label} package`, price, mode, scope: "service",
      medium: mode === "shoot" ? (rule.role === "videographer" ? "video" : "photo") : undefined,
      category: rule.categories[0], unit: onboardingGuide(rule).unit,
    }] : [],
    links: {
      instagram_url: presence.instagram ? instagramUrl(presence.instagram) : "",
      portfolio_url: presence.website ?? "",
      showreel_url: parseWorkLink(draft.filmLink) ?? "",
    },
    works: samples,
  };
}
