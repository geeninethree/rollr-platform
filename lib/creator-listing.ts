import type { SupabaseClient } from "@supabase/supabase-js";
import { CITIES } from "@/lib/cities";
import { instagramUrl, parseInstagram, parseWebsite } from "@/lib/links";
import { onboardingHandle, onboardingPrice, onboardingRule, parsePresence, workLinks, type OnboardingDraft } from "@/lib/onboarding";
import { onboardingWorkProgress, ruleById, type PortfolioRule } from "@/lib/portfolio-rules";
import {
  computeQualityScore,
  meetsPublishRequirements,
  normalizeExternalUrl,
} from "@/lib/portfolio";
import {
  minimumPackagePrice,
  normalizePackages,
  packagesFromCategoryPrices,
  syncCategoryPrices,
  startsFrom,
} from "@/lib/pricing";
import { markReferralEarnedOnPublish } from "@/lib/referrals";
import type { ListingAccess } from "@/lib/plans";
import type { PortfolioItem, ServiceMode, ListingStatus, SubscriptionStatus } from "@/lib/types";
import {
  draftToCreator,
  emptyStudioDraft,
  withSyncedPricing,
  type StudioDraft,
} from "@/lib/studio";

/** First missing requirement for the WhatsApp signup path. The route checks photo receipts first. */
export function onboardingPublishIssue(draft: OnboardingDraft, phoneVerified: boolean) {
  const rule = onboardingRule(draft);
  if (!rule) return { step: 0, message: "Choose at least one category for your work." };
  if (!draft.name.trim()) return { step: 1, message: "Add your name." };
  const { instagram, website } = parsePresence(draft.presence);
  if (!instagram && !website) return { step: 2, message: "Add your Instagram or website." };
  if (!/^[a-z0-9_]{2,40}$/.test(onboardingHandle(draft))) return { step: 2, message: "Use at least two characters in your ROLLR link." };
  if (!phoneVerified) return { step: 3, message: "Verify your WhatsApp number." };
  const photos = new Set(draft.photos.map(({ fingerprint }) => fingerprint)).size;
  const work = workIssue(rule, photos, draft.clips, draft.filmLink);
  if (work) return { step: 4, message: work };
  if (!onboardingPrice(draft.price)) return { step: 5, message: "Set your starting price." };
  const minimum = minimumPackagePrice(rule.categories[0], rule.role === "editor" ? "edit" : "shoot");
  if (onboardingPrice(draft.price) < minimum) {
    return { step: 5, message: `Your starting package should be at least ₹${minimum.toLocaleString("en-IN")}.` };
  }
  return null;
}

function workIssue(rule: PortfolioRule, photos: number, clips: string[], filmLink?: string | null) {
  const links = workLinks(clips);
  const fullFilm = filmLink && workLinks([filmLink])[0];
  const progress = onboardingWorkProgress(rule, photos, links.length, Boolean(fullFilm));
  const remaining = progress.need - progress.have;
  if (remaining > 0) {
    const unit = rule.kind === "clip" ? "clip link" : rule.kind === "before_after" ? "pair or reel" : "photo";
    const units = rule.kind === "before_after" ? "pairs or reels" : `${unit}s`;
    return `Add ${remaining} more ${remaining === 1 ? unit : units}.`;
  }
  if (!progress.linkDone) return "Add a full film or reel link.";
  if (rule.linkMin && fullFilm && links.includes(fullFilm)) return "Add a different link for the full film.";
  return null;
}

export type CreatorListingRow = {
  availability_confirmed_at?: string | null;
  creator_busy_dates?: { day: string }[] | null;
  id: string;
  profile_id: string;
  bio: string | null;
  starting_price: number | null;
  cities: string[] | null;
  sub_regions: string[] | null;
  categories: string[] | null;
  is_featured: boolean | null;
  sub_status: SubscriptionStatus | null;
  trial_ends_at?: string | null;
  paid_until?: string | null;
  tagline: string | null;
  service_modes: string[] | null;
  edit_starting_price: number | null;
  portfolio_url: string | null;
  instagram_url: string | null;
  showreel_url: string | null;
  cover_url: string | null;
  listing_status: string | null;
  works: PortfolioItem[] | null;
  category_prices: Record<string, number> | null;
  pricing_packages?: unknown;
  pricing_notes?: string | null;
  handle?: string | null;
  shoot_media?: StudioDraft["shoot_media"];
  portfolio_rule_id?: string | null;
  event_gallery_url?: string | null;
  cv?: StudioDraft["cv"];
  payment_split?: StudioDraft["payment_split"];
};

export async function ensureCreatorRole(
  supabase: SupabaseClient,
  userId: string,
  fullName?: string
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase.from("profiles").upsert({
      id: userId,
      full_name: fullName || user?.email?.split("@")[0] || "Freelancer",
      email: user?.email || `${userId}@unknown.local`,
      role: "creator",
    });
    return;
  }

  if (profile.role !== "creator") {
    await supabase
      .from("profiles")
      .update({
        role: "creator",
        ...(fullName ? { full_name: fullName } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
  } else if (fullName && fullName !== profile.full_name) {
    await supabase
      .from("profiles")
      .update({
        full_name: fullName,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
  }
}

export async function loadCreatorListing(
  supabase: SupabaseClient,
  userId: string
): Promise<{ draft: StudioDraft; listingId: string | null; access?: ListingAccess; error?: string }> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, avatar_url, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    return {
      draft: emptyStudioDraft(),
      listingId: null,
      error: profileError.message,
    };
  }

  const { data: listing, error: listingError } = await supabase
    .from("creator_profiles")
    .select("*, creator_busy_dates(day)")
    .eq("profile_id", userId)
    .maybeSingle();

  if (listingError) {
    return {
      draft: {
        ...emptyStudioDraft(),
        full_name: profile?.full_name || "",
        avatar_url: profile?.avatar_url || emptyStudioDraft().avatar_url,
      },
      listingId: null,
      error: listingError.message,
    };
  }

  if (!listing) {
    return {
      draft: {
        ...emptyStudioDraft(),
        full_name: profile?.full_name || "",
        avatar_url: profile?.avatar_url || emptyStudioDraft().avatar_url,
      },
      listingId: null,
    };
  }

  const row = listing as CreatorListingRow;
  const works = Array.isArray(row.works) ? (row.works as PortfolioItem[]) : [];
  const modes = (row.service_modes || ["shoot"]).filter(
    (m): m is ServiceMode => m === "shoot" || m === "edit"
  );
  const categories = row.categories?.length ? row.categories : ["Wedding"];
  const existingPrices =
    row.category_prices && typeof row.category_prices === "object"
      ? row.category_prices
      : {};
  // Seed from starting_price if no map yet
  const seeded =
    Object.keys(existingPrices).length > 0
      ? existingPrices
      : Object.fromEntries(
          categories.map((c) => [c, Number(row.starting_price ?? 10000)])
        );
  const legacyPrices = syncCategoryPrices(categories, seeded, "shoot");
  let pricing_packages = normalizePackages(row.pricing_packages);
  if (pricing_packages.length === 0) {
    pricing_packages = packagesFromCategoryPrices(
      categories,
      legacyPrices,
      "shoot"
    );
  }
  const synced = withSyncedPricing(
    {
      categories,
      pricing_packages,
      category_prices: legacyPrices,
      starting_price: Number(row.starting_price ?? 0),
      edit_starting_price: Number(row.edit_starting_price ?? 0),
    },
    { seedIfEmpty: pricing_packages.length === 0 }
  );

  const draft: StudioDraft = {
    cities: row.cities?.length ? row.cities : undefined,
    handle: row.handle ?? undefined,
    shoot_media: row.shoot_media,
    portfolio_rule_id: row.portfolio_rule_id ?? undefined,
    event_gallery_url: row.event_gallery_url ?? undefined,
    cv: row.cv ?? undefined,
    payment_split: row.payment_split ?? undefined,
    busy_dates: row.creator_busy_dates?.map(({ day }) => day) ?? [],
    availability_confirmed_at: row.availability_confirmed_at,
    full_name: profile?.full_name || "",
    tagline: row.tagline || "",
    bio: row.bio || "",
    avatar_url: profile?.avatar_url || emptyStudioDraft().avatar_url,
    cover_url: row.cover_url || emptyStudioDraft().cover_url,
    starting_price: synced.starting_price,
    edit_starting_price: Number(row.edit_starting_price ?? 0),
    category_prices: synced.category_prices,
    pricing_packages: synced.pricing_packages,
    pricing_notes: row.pricing_notes || "",
    sub_regions: row.sub_regions ?? ["Bandra"],
    categories,
    service_modes: modes.length ? modes : ["shoot"],
    links: {
      portfolio_url: row.portfolio_url || "",
      instagram_url: row.instagram_url || "",
      showreel_url: row.showreel_url || "",
    },
    works,
    listing_status: (row.listing_status as ListingStatus) || "draft",
    updated_at: new Date().toISOString(),
  };

  return {
    draft,
    listingId: row.id,
    access: {
      listing_status: draft.listing_status,
      sub_status: row.sub_status,
      trial_ends_at: row.trial_ends_at,
      paid_until: row.paid_until,
    },
  };
}

export type SaveListingResult = {
  ok: boolean;
  listingId?: string;
  error?: string;
  draft?: StudioDraft;
};

export async function saveCreatorListing(
  supabase: SupabaseClient,
  userId: string,
  draft: StudioDraft,
  opts?: { submitForReview?: boolean }
): Promise<SaveListingResult> {
  const rule = ruleById(draft.portfolio_rule_id);
  const instagram = rule ? parseInstagram(draft.links.instagram_url) : null;
  const website = rule ? parseWebsite(draft.links.portfolio_url) : null;
  if (rule && draft.listing_status === "published") {
    if (!draft.full_name.trim()) return { ok: false, error: "Add your name." };
    if (!instagram && !website) return { ok: false, error: "Add your Instagram or website." };
    const mode = rule.role === "editor" ? "edit" : "shoot";
    const works = draft.works.filter((work) => work.role === mode || work.role === "both");
    const images = new Set(works.filter((work) => work.media_type === "image" && work.url).map((work) => work.url));
    const clips = works.flatMap((work) => work.media_type === "video" && work.video_url ? [work.video_url] : []);
    const issue = workIssue(rule, images.size, clips, draft.links.showreel_url);
    if (issue) return { ok: false, error: issue };
    if (!startsFrom(draft.pricing_packages, mode, { categories: draft.categories })) {
      return { ok: false, error: "Add a starting package for your category. Check the minimum shown under Pricing." };
    }
  }
  await ensureCreatorRole(supabase, userId, draft.full_name.trim() || undefined);

  let listingStatus = draft.listing_status;
  if (opts?.submitForReview) {
    const creator = draftToCreator(draft);
    // Manual vetting: never auto-publish. Admin approves from /admin.
    listingStatus = meetsPublishRequirements(creator)
      ? "pending_review"
      : "draft";
  }

  // Already published creators can re-save without unpublishing unless they
  // only hit "save draft" without submit. If they submit again while published, keep published.
  if (
    opts?.submitForReview &&
    draft.listing_status === "published" &&
    meetsPublishRequirements(draftToCreator(draft))
  ) {
    listingStatus = "published";
  }

  const synced = withSyncedPricing(draft);
  const payload: Record<string, unknown> = {
    profile_id: userId,
    bio: draft.bio.trim() || null,
    starting_price: synced.starting_price,
    cities: draft.cities ?? [CITIES[0].name],
    sub_regions: draft.sub_regions,
    categories: draft.categories,
    tagline: draft.tagline.trim() || null,
    service_modes: draft.service_modes,
    edit_starting_price: synced.edit_starting_price,
    portfolio_url: normalizeExternalUrl(draft.links.portfolio_url ?? "") || null,
    instagram_url: normalizeExternalUrl(draft.links.instagram_url ?? "") || null,
    showreel_url: normalizeExternalUrl(draft.links.showreel_url ?? "") || null,
    cover_url: draft.cover_url || null,
    listing_status: listingStatus,
    works: draft.works,
    category_prices: synced.category_prices,
    pricing_packages: synced.pricing_packages,
    pricing_notes: draft.pricing_notes?.trim().slice(0, 1000) || null,
    ...(draft.event_gallery_url !== undefined && { event_gallery_url: parseWebsite(draft.event_gallery_url) }),
    ...(draft.cv !== undefined && { cv: draft.cv }),
    ...(draft.payment_split !== undefined && { payment_split: draft.payment_split }),
    ...(rule && {
      instagram_handle: instagram,
      instagram_url: instagram ? instagramUrl(instagram) : null,
      portfolio_url: website,
      website_url: website,
    }),
    // Featured flag reserved for later tiers — not auto on publish
    is_featured: false,
  };

  const { data: existing } = await supabase
    .from("creator_profiles")
    .select("id")
    .eq("profile_id", userId)
    .maybeSingle();

  let listingId: string | undefined;
  let errorMsg: string | undefined;

  if (existing?.id) {
    const { data, error } = await supabase
      .from("creator_profiles")
      .update(payload)
      .eq("profile_id", userId)
      .select("id")
      .single();
    if (error) errorMsg = error.message;
    else listingId = data.id;
  } else {
    const { data, error } = await supabase
      .from("creator_profiles")
      .insert(payload)
      .select("id")
      .single();
    if (error) errorMsg = error.message;
    else listingId = data.id;
  }

  // Retry stripping optional columns if migration not applied yet
  if (
    errorMsg &&
    (errorMsg.includes("category_prices") ||
      errorMsg.includes("pricing_packages") ||
      errorMsg.includes("pricing_notes"))
  ) {
    const rest = { ...payload };
    if (errorMsg.includes("pricing_packages") || errorMsg.includes("pricing_notes")) {
      delete rest.pricing_packages;
      delete rest.pricing_notes;
    }
    if (errorMsg.includes("category_prices")) {
      delete rest.category_prices;
    }
    if (existing?.id) {
      const { data, error } = await supabase
        .from("creator_profiles")
        .update(rest)
        .eq("profile_id", userId)
        .select("id")
        .single();
      if (error) errorMsg = error.message;
      else {
        errorMsg = undefined;
        listingId = data.id;
      }
    } else {
      const { data, error } = await supabase
        .from("creator_profiles")
        .insert(rest)
        .select("id")
        .single();
      if (error) errorMsg = error.message;
      else {
        errorMsg = undefined;
        listingId = data.id;
      }
    }
  }

  if (draft.avatar_url || draft.full_name) {
    await supabase
      .from("profiles")
      .update({
        avatar_url: draft.avatar_url || null,
        full_name: draft.full_name.trim() || undefined,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
  }

  if (errorMsg) {
    return { ok: false, error: errorMsg };
  }


  // Successful onboard: referred creator published → referrer earns ₹50
  if (listingStatus === "published") {
    await markReferralEarnedOnPublish(supabase, userId);
  }

  const nextDraft: StudioDraft = {
    ...draft,
    ...synced,
    starting_price: synced.starting_price,
    listing_status: listingStatus,
    updated_at: new Date().toISOString(),
  };

  return { ok: true, listingId, draft: nextDraft };
}

export function qualityFromDraft(draft: StudioDraft) {
  const creator = draftToCreator(draft);
  return {
    score: computeQualityScore(creator),
    ready: meetsPublishRequirements(creator),
    creator,
  };
}
