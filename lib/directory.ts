import { LAUNCH_FREE } from "@/lib/plans";
import { CITIES, displayCity } from "@/lib/cities";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeQualityScore,
  itemsFromUrls,
  mergeWorks,
} from "@/lib/portfolio";
import {
  normalizePackages,
  startsFrom,
} from "@/lib/pricing";
import { EDIT_SPECIALTIES, inferShootMedia } from "@/lib/categories";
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
  trial_ends_at?: string | null;
  paid_until?: string | null;
  cv?: unknown;
  creator_busy_dates?: { day: string }[] | null;
  availability_confirmed_at?: string | null;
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
  const pricing_packages = normalizePackages(row.pricing_packages);
  const edit_specialties = EDIT_SPECIALTIES.filter((category) => categories.includes(category) ||
    pricing_packages.some((pkg) => pkg.mode === "edit" && pkg.category === category));
  const pricing_notes = row.pricing_notes || null;

  const fromPrice =
    startsFrom(pricing_packages, "shoot", { categories });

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
    full_name: profile?.full_name || "Freelancer",
    avatar_url: profile?.avatar_url || null,
    bio: row.bio,
    starting_price: fromPrice,
    cities: row.cities?.length ? row.cities.map(displayCity) : [CITIES[0].name],
    sub_regions: (row.sub_regions || []).map(displayCity),
    categories,
    is_featured: Boolean(row.is_featured),
    sub_status: (row.sub_status as SubscriptionStatus) || "inactive",
    cover_url:
      row.cover_url ||
      finalWorks.find((work) => work.url)?.url ||
      "",
    portfolio: shootUrls.length ? shootUrls : finalWorks.map((w) => w.url).filter(Boolean),
    tagline: row.tagline || "Photo, video or editing services",
    rating: Number(row.rating_avg ?? 0) || 0,
    review_count: Number(row.review_count ?? 0) || 0,
    response_label: "They’ll message you if they accept",
    service_modes: modes.length ? modes : ["shoot"],
    shoot_media: inferShootMedia(row.shoot_media, categories, row.tagline),
    edit_starting_price: startsFrom(pricing_packages, "edit", { categories: [...categories, ...edit_specialties] }),
    edit_specialties: [...edit_specialties],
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
  base.trial_ends_at = row.trial_ends_at ?? null;
  base.paid_until = row.paid_until ?? null;
  base.cv = parseCv(row.cv);
  base.busy_dates = (row.creator_busy_dates ?? []).map((d) => d.day);
  base.availability_confirmed_at = row.availability_confirmed_at;

  return { ...base, quality_score: computeQualityScore(base) };
}

const CREATOR_FIELDS = `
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
trial_ends_at,
paid_until,
cv,
creator_busy_dates ( day ),
availability_confirmed_at,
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
`;

/** Published portfolios remain discoverable during launch. */
export async function fetchPublishedCreators(
  supabase: SupabaseClient
): Promise<{ creators: CreatorCardModel[]; error?: string }> {
  const { data, error } = await supabase
    .from(LAUNCH_FREE ? "creator_profiles" : "listed_creators")
    .select(CREATOR_FIELDS)
    .eq("listing_status", "published")
    .order("review_count", { ascending: false });

  if (error) return { creators: [], error: error.message };
  return { creators: (data ?? []).map((row) => rowToCreatorCard(row as unknown as Row)) };
}

/** Read all published showcase identifiers, including past the PostgREST row limit. */
export async function fetchPublishedShowcaseHandles(supabase: SupabaseClient) {
  const handles: string[] = [];
  let lastId: string | undefined;
  for (;;) {
    let query = supabase
      .from(LAUNCH_FREE ? "creator_profiles" : "listed_creators")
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

/** Direct showcase lookups include published profiles whose access has ended. */
export async function fetchCreatorById(
  supabase: SupabaseClient,
  id: string,
  column: "id" | "handle" = "id"
): Promise<{ creator: CreatorCardModel | null; error?: string }> {
  const { data, error } = await supabase
    .from("creator_profiles")
    .select(CREATOR_FIELDS)
    .eq("listing_status", "published")
    .eq(column, id)
    .maybeSingle();

  if (error) return { creator: null, error: error.message };
  return { creator: data ? rowToCreatorCard(data as unknown as Row) : null };
}
