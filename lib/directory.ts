import { CITIES } from "@/lib/cities";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeQualityScore,
  itemsFromUrls,
  mergeWorks,
} from "@/lib/portfolio";
import {
  ensurePackages,
  minPackagePrice,
  normalizePackages,
} from "@/lib/pricing";
import { inferShootMedia } from "@/lib/categories";
import type {
  CreatorCardModel,
  CreatorCV,
  ListingStatus,
  PortfolioItem,
  ServiceMode,
  SubscriptionStatus,
} from "@/lib/types";

type Row = {
  id: string;
  profile_id: string;
  bio: string | null;
  starting_price: number | null;
  cities: string[] | null;
  sub_regions: string[] | null;
  categories: string[] | null;
  is_featured: boolean | null;
  sub_status: string | null;
  tagline: string | null;
  service_modes: string[] | null;
  shoot_media?: string[] | null;
  handle?: string | null;
  instagram_handle?: string | null;
  website_url?: string | null;
  event_gallery_url?: string | null;
  payment_split?: unknown;
  portfolio_rule_id?: string | null;
  published_at?: string | null;
  cv?: unknown;
  creator_busy_dates?: { day: string }[] | null;
  edit_starting_price: number | null;
  portfolio_url: string | null;
  instagram_url: string | null;
  showreel_url: string | null;
  cover_url: string | null;
  listing_status: string | null;
  works: PortfolioItem[] | unknown;
  category_prices: Record<string, number> | null;
  pricing_packages?: unknown;
  pricing_notes?: string | null;
  rating_avg?: number | null;
  review_count?: number | null;
  profiles: {
    full_name: string;
    avatar_url: string | null;
  } | null;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function objectList(raw: unknown) {
  return Array.isArray(raw) ? raw.filter(isObject) : [];
}

function text(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function strings(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((value): value is string => typeof value === "string") : [];
}

function parseWorks(raw: unknown): PortfolioItem[] {
  return objectList(raw).flatMap((work, index) => {
    if (typeof work.url !== "string" || (!work.url && !(work.media_type === "video" && work.video_url))) return [];
    return [{
      id: text(work.id) ?? `work-${index}`,
      url: work.url,
      media_type: work.media_type === "video" ? "video" : "image",
      video_url: text(work.video_url),
      title: text(work.title),
      caption: text(work.caption),
      category: text(work.category),
      role: work.role === "edit" || work.role === "both" ? work.role : "shoot",
      is_featured: work.is_featured === true,
      sort_order: typeof work.sort_order === "number" ? work.sort_order : index,
    }];
  });
}

function parseCv(raw: unknown): CreatorCV | null {
  if (!isObject(raw)) return null;
  return {
    since_year: typeof raw.since_year === "number" ? raw.since_year : null,
    known_for: strings(raw.known_for),
    gear: strings(raw.gear),
    clients: strings(raw.clients),
    delivery_promise: text(raw.delivery_promise),
    chapters: objectList(raw.chapters).flatMap((chapter, index) => {
      const images = strings(chapter.images).filter(Boolean);
      return images.length ? [{
        id: text(chapter.id) ?? `chapter-${index}`,
        title: text(chapter.title) ?? "Selected work",
        images,
        venue: text(chapter.venue),
        date: text(chapter.date),
        note: text(chapter.note),
      }] : [];
    }),
    timeline: objectList(raw.timeline).flatMap(({ year, title, detail }) =>
      typeof year === "number" && typeof title === "string" ? [{ year, title, detail: text(detail) }] : []),
    faq: objectList(raw.faq).flatMap(({ q, a }) =>
      typeof q === "string" && typeof a === "string" ? [{ q, a }] : []),
  };
}

export function rowToCreatorCard(row: Row): CreatorCardModel {
  const profile = row.profiles;
  const works = parseWorks(row.works);
  const modes = (row.service_modes || ["shoot"]).filter(
    (m): m is ServiceMode => m === "shoot" || m === "edit"
  );
  const categories = row.categories?.length ? row.categories : [];
  const category_prices =
    row.category_prices && typeof row.category_prices === "object"
      ? (row.category_prices as Record<string, number>)
      : {};
  const pricing_packages = ensurePackages({
    pricing_packages: normalizePackages(row.pricing_packages),
    categories,
    category_prices,
    starting_price: row.starting_price,
    edit_starting_price: row.edit_starting_price,
    service_modes: modes.length ? modes : ["shoot"],
  });
  const pricing_notes = row.pricing_notes || null;

  const fromPrice =
    minPackagePrice(pricing_packages) || 0;

  // If works empty, synthesize from cover so cards don't look broken
  let finalWorks = works;
  if (finalWorks.length === 0 && row.cover_url) {
    finalWorks = itemsFromUrls([row.cover_url], "shoot", {
      prefix: row.id,
      category: categories[0],
    });
  }

  const shootUrls = finalWorks
    .filter((w) => w.url && (w.role === "shoot" || w.role === "both"))
    .map((w) => w.url);
  const editUrls = finalWorks
    .filter((w) => w.url && (w.role === "edit" || w.role === "both"))
    .map((w) => w.url);

  const base: CreatorCardModel = {
    id: row.id,
    profile_id: row.profile_id,
    full_name: profile?.full_name || "Creator",
    avatar_url: profile?.avatar_url || null,
    bio: row.bio,
    starting_price: fromPrice,
    cities: row.cities?.length ? row.cities : [CITIES[0].name],
    sub_regions: row.sub_regions || [],
    categories,
    is_featured: Boolean(row.is_featured),
    sub_status: (row.sub_status as SubscriptionStatus) || "inactive",
    cover_url:
      row.cover_url ||
      finalWorks.find((work) => work.url)?.url ||
      "",
    portfolio: shootUrls.length ? shootUrls : finalWorks.map((w) => w.url).filter(Boolean),
    tagline: row.tagline || "Visual creator",
    rating: Number(row.rating_avg ?? 0) || 0,
    review_count: Number(row.review_count ?? 0) || 0,
    response_label: "Message after brief accept",
    service_modes: modes.length ? modes : ["shoot"],
    shoot_media: inferShootMedia(row.shoot_media, categories, row.tagline),
    edit_starting_price: Number(row.edit_starting_price ?? 0),
    edit_portfolio: editUrls,
    works: finalWorks.length ? finalWorks : mergeWorks(),
    links: {
      portfolio_url: row.portfolio_url,
      instagram_url: row.instagram_url,
      showreel_url: row.showreel_url,
    },
    listing_status: (row.listing_status as ListingStatus) || "draft",
    quality_score: 0,
    category_prices,
    pricing_packages,
    pricing_notes,
  };

  base.handle = row.handle || row.id;
  base.instagram_handle = row.instagram_handle ?? null;
  base.website_url = row.website_url ?? null;
  base.event_gallery_url = row.event_gallery_url ?? null;
  base.payment_split = objectList(row.payment_split).flatMap(({ label, percent, when }) =>
    typeof label === "string" && typeof percent === "number" && typeof when === "string" ? [{ label, percent, when }] : []);
  base.portfolio_rule_id = row.portfolio_rule_id ?? null;
  base.published_at = row.published_at ?? null;
  base.cv = parseCv(row.cv);
  base.busy_dates = (row.creator_busy_dates ?? []).map((d) => d.day);

  return { ...base, quality_score: computeQualityScore(base) };
}

/** Published listings only — no mock data. */
export async function fetchPublishedCreators(
  supabase: SupabaseClient
): Promise<{ creators: CreatorCardModel[]; error?: string }> {
  const { data, error } = await supabase
    .from("creator_profiles")
    .select(
      `
      id,
      profile_id,
      bio,
      starting_price,
      cities,
      sub_regions,
      categories,
      is_featured,
      sub_status,
      tagline,
      service_modes,
      shoot_media,
      handle,
      instagram_handle,
      website_url,
      event_gallery_url,
      payment_split,
      portfolio_rule_id,
      published_at,
      cv,
      creator_busy_dates ( day ),
      edit_starting_price,
      portfolio_url,
      instagram_url,
      showreel_url,
      cover_url,
      listing_status,
      works,
      category_prices,
      pricing_packages,
      pricing_notes,
      rating_avg,
      review_count,
      profiles!inner (
        full_name,
        avatar_url
      )
    `
    )
    .eq("listing_status", "published")
    .order("review_count", { ascending: false });

  if (error) {
    // Fallback without optional pricing columns if migrations not applied
    if (
      error.message.includes("category_prices") ||
      error.message.includes("pricing_packages") ||
      error.message.includes("pricing_notes") ||
      error.message.includes("column")
    ) {
      const retry = await supabase
        .from("creator_profiles")
        .select(
          `
          id,
          profile_id,
          bio,
          starting_price,
          cities,
          sub_regions,
          categories,
          is_featured,
          sub_status,
          tagline,
          service_modes,
          shoot_media,
          handle,
          instagram_handle,
          website_url,
          event_gallery_url,
          payment_split,
          portfolio_rule_id,
          published_at,
          cv,
          creator_busy_dates ( day ),
          edit_starting_price,
          portfolio_url,
          instagram_url,
          showreel_url,
          cover_url,
          listing_status,
          works,
          profiles!inner (
            full_name,
            avatar_url
          )
        `
        )
        .eq("listing_status", "published");

      if (retry.error) {
        return { creators: [], error: retry.error.message };
      }

      const creators = (retry.data || []).map((r) =>
        rowToCreatorCard({
          ...(r as unknown as Row),
          category_prices: null,
        })
      );
      return { creators };
    }

    return { creators: [], error: error.message };
  }

  const creators = (data || []).map((r) =>
    rowToCreatorCard(r as unknown as Row)
  );
  return { creators };
}

/** Read all published showcase identifiers, including past the PostgREST row limit. */
export async function fetchPublishedShowcaseHandles(supabase: SupabaseClient) {
  const handles: string[] = [];
  let lastId: string | undefined;
  for (;;) {
    let query = supabase
      .from("creator_profiles")
      .select("id, handle, profiles!inner(full_name)")
      .eq("listing_status", "published")
      .order("id")
      .limit(500);
    if (lastId) query = query.gt("id", lastId);

    const { data, error } = await query;
    if (error) throw new Error("Could not load published showcases for the sitemap.");
    if (!data.length) return handles;

    handles.push(...data.map((row) => row.handle || row.id));
    lastId = data[data.length - 1].id;
  }
}

export async function fetchCreatorByHandle(
  supabase: SupabaseClient,
  handle: string
) {
  // Older published profiles may have no handle and use their ID in showcase links.
  const isId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(handle);
  return fetchCreatorById(supabase, handle.toLowerCase(), isId ? "id" : "handle");
}

export async function fetchCreatorById(
  supabase: SupabaseClient,
  id: string,
  column: "id" | "handle" = "id"
): Promise<{ creator: CreatorCardModel | null; error?: string }> {
  const { data, error } = await supabase
    .from("creator_profiles")
    .select(
      `
      id,
      profile_id,
      bio,
      starting_price,
      cities,
      sub_regions,
      categories,
      is_featured,
      sub_status,
      tagline,
      service_modes,
      shoot_media,
      handle,
      instagram_handle,
      website_url,
      event_gallery_url,
      payment_split,
      portfolio_rule_id,
      published_at,
      cv,
      creator_busy_dates ( day ),
      edit_starting_price,
      portfolio_url,
      instagram_url,
      showreel_url,
      cover_url,
      listing_status,
      works,
      category_prices,
      pricing_packages,
      pricing_notes,
      rating_avg,
      review_count,
      profiles!inner (
        full_name,
        avatar_url
      )
    `
    )
    .eq(column, id)
    .maybeSingle();

  if (error) {
    // Retry without optional pricing columns
    const retry = await supabase
      .from("creator_profiles")
      .select(
        `
        id,
        profile_id,
        bio,
        starting_price,
        cities,
        sub_regions,
        categories,
        is_featured,
        sub_status,
        tagline,
        service_modes,
        shoot_media,
        handle,
        instagram_handle,
        website_url,
        event_gallery_url,
        payment_split,
        portfolio_rule_id,
        published_at,
        cv,
        creator_busy_dates ( day ),
        edit_starting_price,
        portfolio_url,
        instagram_url,
        showreel_url,
        cover_url,
        listing_status,
        works,
        profiles!inner (
          full_name,
          avatar_url
        )
      `
      )
      .eq(column, id)
      .maybeSingle();

    if (retry.error) return { creator: null, error: retry.error.message };
    if (!retry.data || retry.data.listing_status !== "published") return { creator: null };
    return {
      creator: rowToCreatorCard({
        ...(retry.data as unknown as Row),
        category_prices: null,
      }),
    };
  }

  if (!data) return { creator: null };
  // RLS only returns published (or owner/admin). Treat non-published as missing for public.
  const row = data as unknown as Row;
  if (row.listing_status !== "published") {
    return { creator: null };
  }
  return { creator: rowToCreatorCard(row) };
}
