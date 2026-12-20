import { creatorIsListed, TRIAL_SECONDS } from "@/lib/plans";
import type { CreatorCardModel, CreatorCV, JobBrief } from "@/lib/types";
import { ensurePackages } from "@/lib/pricing";
import {
  computeQualityScore,
  itemsFromUrls,
  mergeWorks,
} from "@/lib/portfolio";
import { syncCategoryPrices } from "@/lib/pricing";

const img = (id: string, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`;

type CreatorSeed = Omit<
  CreatorCardModel,
  "works" | "links" | "listing_status" | "quality_score" | "category_prices"
>;

const MOCK_CREATORS_RAW: CreatorSeed[] = [
  {
    id: "c1",
    profile_id: "p1",
    full_name: "Aarav Mehta",
    avatar_url: img("photo-1507003211169-0a1dd7228f2d", 200),
    tagline: "Cinematic wedding films",
    bio: "Wedding and destination films with clean cinematic edits. Same-day teaser reels for Bandra, Juhu, and South Mumbai venues.",
    starting_price: 25000,
    cities: ["Mumbai"],
    sub_regions: ["Bandra", "Juhu", "South Mumbai"],
    categories: ["Wedding", "Fashion"],
    is_featured: true,
    sub_status: "active",
    cover_url: img("photo-1519741497674-611481863552"),
    portfolio: [
      img("photo-1606800052052-a08af7148866"),
      img("photo-1465495976277-4387d4b0b4c6"),
      img("photo-1520854221256-17451cc331bf"),
    ],
    rating: 4.9,
    review_count: 48,
    response_label: "Usually replies in under 2 hours",
    service_modes: ["shoot", "edit"],
    shoot_media: ["photo", "video"],
    edit_tagline: "Wedding films & same-day teasers",
    edit_bio:
      "Full wedding film cuts, colour, and same-day teasers from multi-cam kits. Remote edit accepted with clear shot lists.",
    edit_starting_price: 12000,
    edit_specialties: ["Wedding film", "Same-day teaser", "Colour grade"],
    edit_softwares: ["DaVinci Resolve", "Premiere Pro"],
    turnaround_label: "Teaser 48h · Film 2–3 weeks",
    edit_portfolio: [
      img("photo-1511285560929-80b456fea0bc"),
      img("photo-1465495976277-4387d4b0b4c6"),
      img("photo-1529636798458-92182e662485"),
    ],
  },
  {
    id: "c2",
    profile_id: "p2",
    full_name: "Priya Shah",
    avatar_url: img("photo-1494790108377-be9c29b29330", 200),
    tagline: "Nightclub & event stills",
    bio: "Low-light specialist for clubs and late nights across Bandra–Andheri. Quick photo delivery for guests and brands.",
    starting_price: 12000,
    cities: ["Mumbai"],
    sub_regions: ["Bandra", "Andheri", "Powai"],
    categories: ["Nightclub", "Concert"],
    is_featured: true,
    sub_status: "active",
    cover_url: img("photo-1470229722913-7c0e2dbbafd3"),
    portfolio: [
      img("photo-1514525253161-7a46d19cd819"),
      img("photo-1514525253161-7a46d19cd819"),
      img("photo-1493225457124-a3eb161ffa5f"),
    ],
    rating: 4.8,
    review_count: 36,
    response_label: "Usually replies the same day",
    service_modes: ["shoot", "edit"],
    shoot_media: ["photo"],
    edit_tagline: "Event recaps & vertical reels",
    edit_bio:
      "Nightclub and concert highlights. Get edited photos and Instagram videos the next morning.",
    edit_starting_price: 6000,
    edit_specialties: ["Reels / vertical", "Same-day teaser"],
    edit_softwares: ["Lightroom", "Premiere Pro", "CapCut"],
    turnaround_label: "Selected photos overnight · Reels in 1–2 days",
    edit_portfolio: [
      img("photo-1514525253161-7a46d19cd819"),
      img("photo-1514525253161-7a46d19cd819"),
      img("photo-1501386761578-eac5c94b800a"),
    ],
  },
  {
    id: "c3",
    profile_id: "p3",
    full_name: "Rohan Desai",
    avatar_url: img("photo-1472099645785-5658abf4ff4e", 200),
    tagline: "Corporate multi-cam coverage",
    bio: "Conference and summit coverage with multi-cam setups. Clean highlight reels for keynotes, panels, and brand stages.",
    starting_price: 18000,
    cities: ["Mumbai"],
    sub_regions: ["BKC", "Worli", "South Mumbai"],
    categories: ["Corporate", "Product"],
    is_featured: false,
    sub_status: "inactive",
    cover_url: img("photo-1540575467063-178a50c2df87"),
    portfolio: [
      img("photo-1505373877841-8d25f7d46678"),
      img("photo-1475721027785-f74eccf877e2"),
      img("photo-1559223607-a43c990c692c"),
    ],
    rating: 4.6,
    review_count: 21,
    response_label: "Usually replies within a day",
    service_modes: ["shoot"],
    shoot_media: ["photo"],
  },
  {
    id: "c4",
    profile_id: "p4",
    full_name: "Ananya Iyer",
    avatar_url: img("photo-1438761681033-6461ffad8d80", 200),
    tagline: "Fashion lookbooks & brand film",
    bio: "Soft editorial lighting for lookbooks and short brand films. Strong colour direction for Mumbai labels and agencies.",
    starting_price: 15000,
    cities: ["Mumbai"],
    sub_regions: ["Juhu", "Bandra", "Andheri"],
    categories: ["Fashion", "Product"],
    is_featured: true,
    sub_status: "active",
    cover_url: img("photo-1469334031218-e382a71b716b"),
    portfolio: [
      img("photo-1515886657613-9f3515b0c78f"),
      img("photo-1483985988355-763728e1935b"),
      img("photo-1509631179647-0177331693ae"),
    ],
    rating: 4.9,
    review_count: 29,
    response_label: "Usually replies in under 3 hours",
    service_modes: ["shoot", "edit"],
    shoot_media: ["photo"],
    edit_tagline: "Colour & fashion film polish",
    edit_bio:
      "Fashion photos, colour editing and short videos for brands. She edits your footage or her own.",
    edit_starting_price: 9000,
    edit_specialties: ["Colour grade", "Product polish", "Reels / vertical"],
    edit_softwares: ["DaVinci Resolve", "Photoshop"],
    turnaround_label: "Selected photos in 3–5 days · Video in 1–2 weeks",
    edit_portfolio: [
      img("photo-1515886657613-9f3515b0c78f"),
      img("photo-1509631179647-0177331693ae"),
      img("photo-1483985988355-763728e1935b"),
    ],
  },
  {
    id: "c5",
    profile_id: "p5",
    full_name: "Kabir Khan",
    avatar_url: img("photo-1500648767791-00dcc994a43e", 200),
    tagline: "Property walkthroughs & reels",
    bio: "Luxury listing reels and stills for brokers and developers. Gimbal walkthroughs tailored for Instagram and portals.",
    starting_price: 8000,
    cities: ["Mumbai"],
    sub_regions: ["Navi Mumbai", "Thane", "Powai"],
    categories: ["Real Estate"],
    is_featured: false,
    sub_status: "inactive",
    cover_url: img("photo-1600596542815-ffad4c1539a9"),
    portfolio: [
      img("photo-1600585154340-be6161a56a0c"),
      img("photo-1600607687939-ce8a6c25118c"),
      img("photo-1600566753190-17f0baa2a6c3"),
    ],
    rating: 4.5,
    review_count: 17,
    response_label: "Usually replies within a day",
    service_modes: ["shoot"],
    shoot_media: ["photo", "video"],
  },
  {
    id: "c6",
    profile_id: "p6",
    full_name: "Meher Patel",
    avatar_url: img("photo-1544005313-94ddf0286df2", 200),
    tagline: "Live music & festival docs",
    bio: "Stage and crowd coverage for gigs and festivals. Fast social galleries when you need posts the same night.",
    starting_price: 14000,
    cities: ["Mumbai"],
    sub_regions: ["Andheri", "Worli", "Bandra"],
    categories: ["Concert", "Nightclub"],
    is_featured: false,
    sub_status: "past_due",
    cover_url: img("photo-1501386761578-eac5c94b800a"),
    portfolio: [
      img("photo-1501386761578-eac5c94b800a"),
      img("photo-1429962714451-bb934ecdc4ec"),
      img("photo-1506157786151-b8491531f063"),
    ],
    rating: 4.7,
    review_count: 24,
    response_label: "Usually replies the same day",
    service_modes: ["shoot", "edit"],
    shoot_media: ["video"],
    edit_tagline: "Live cuts & multi-cam sync",
    edit_bio:
      "I edit concert footage from multiple cameras, social media clips and festival videos for bands and venues across Mumbai.",
    edit_starting_price: 7000,
    edit_specialties: ["Multi-cam edit", "Reels / vertical"],
    edit_softwares: ["Premiere Pro", "After Effects"],
    turnaround_label: "Social media clips in 1 day · Full set in 1 week",
    edit_portfolio: [
      img("photo-1501386761578-eac5c94b800a"),
      img("photo-1429962714451-bb934ecdc4ec"),
      img("photo-1501386761578-eac5c94b800a"),
    ],
  },
  {
    id: "c7",
    profile_id: "p7",
    full_name: "Ishaan Rao",
    avatar_url: img("photo-1519085360753-af0119f7cbe7", 200),
    tagline: "Intimate wedding photography",
    bio: "Quiet, film-inspired wedding photography for couples who want candids over stiff poses. South Mumbai and Bandra specialist.",
    starting_price: 22000,
    cities: ["Mumbai"],
    sub_regions: ["South Mumbai", "Bandra", "Juhu"],
    categories: ["Wedding"],
    is_featured: true,
    sub_status: "active",
    cover_url: img("photo-1511285560929-80b456fea0bc"),
    portfolio: [
      img("photo-1583939003579-730e3918a45a"),
      img("photo-1591604466107-ec97de577aff"),
      img("photo-1529636798458-92182e662485"),
    ],
    rating: 5.0,
    review_count: 41,
    response_label: "Usually replies in under 2 hours",
    service_modes: ["shoot", "edit"],
    shoot_media: ["photo", "video"],
    edit_tagline: "Film-inspired wedding galleries",
    edit_bio:
      "I pick and edit photos for wedding albums, including work from other photographers.",
    edit_starting_price: 10000,
    edit_specialties: ["Wedding film", "Colour grade"],
    edit_softwares: ["Lightroom", "Capture One"],
    turnaround_label: "Preview 1 week · Full gallery 3 weeks",
    edit_portfolio: [
      img("photo-1583939003579-730e3918a45a"),
      img("photo-1511285560929-80b456fea0bc"),
      img("photo-1591604466107-ec97de577aff"),
    ],
  },
  {
    id: "c8",
    profile_id: "p8",
    full_name: "Sana Qureshi",
    avatar_url: img("photo-1534528741775-53994a69daeb", 200),
    tagline: "Product & F&B content",
    bio: "Still and motion for F&B brands, menus, and product drops. Colour-true work for Instagram, menus, and e-commerce.",
    starting_price: 9000,
    cities: ["Mumbai"],
    sub_regions: ["Bandra", "Andheri", "Powai"],
    categories: ["Product", "Corporate"],
    is_featured: false,
    sub_status: "inactive",
    cover_url: img("photo-1414235077428-338989a2e8c0"),
    portfolio: [
      img("photo-1556910103-1c02745aae4d"),
      img("photo-1495474472287-4d71bcdd2085"),
      img("photo-1504674900247-0877df9cc836"),
    ],
    rating: 4.6,
    review_count: 19,
    response_label: "Usually replies within a day",
    service_modes: ["shoot"],
    shoot_media: ["photo"],
  },
  // Edit-primary creators
  {
    id: "c9",
    profile_id: "p9",
    full_name: "Dev Kapoor",
    avatar_url: img("photo-1506794778202-cad84cf45f1d", 200),
    tagline: "Post house — wedding & corporate",
    bio: "Dedicated post specialist. Bring footage; leave with a graded film, reels, and delivery masters.",
    starting_price: 0,
    cities: ["Mumbai"],
    sub_regions: ["Andheri", "Bandra", "Powai"],
    categories: ["Wedding", "Corporate"],
    is_featured: true,
    sub_status: "active",
    cover_url: img("photo-1574717024653-61fd2cf4d44d"),
    portfolio: [
      img("photo-1492691527719-9d1e07e534b4"),
      img("photo-1478720568477-152d9b164e26"),
      img("photo-1485846234645-a62644f84728"),
    ],
    rating: 4.9,
    review_count: 52,
    response_label: "Usually replies in under 4 hours",
    service_modes: ["edit"],
    edit_tagline: "Full post for wedding & brand film",
    edit_bio:
      "I edit wedding videos and company event highlights, and adjust video colours. Send me your footage online.",
    edit_starting_price: 15000,
    edit_specialties: [
      "Wedding film",
      "Corporate highlight",
      "Colour grade",
      "Multi-cam edit",
    ],
    edit_softwares: ["DaVinci Resolve", "Premiere Pro", "After Effects"],
    turnaround_label: "Teaser 72h · Long film 2–4 weeks",
    edit_portfolio: [
      img("photo-1492691527719-9d1e07e534b4"),
      img("photo-1478720568477-152d9b164e26"),
      img("photo-1485846234645-a62644f84728"),
    ],
  },
  {
    id: "c10",
    profile_id: "p10",
    full_name: "Naina Joshi",
    avatar_url: img("photo-1487412720507-e7ab37603c6f", 200),
    tagline: "I edit reels for social media and food businesses",
    bio: "Vertical-first editor for Mumbai F&B and personal brands. Hooks, captions, and platform-ready exports.",
    starting_price: 0,
    cities: ["Mumbai"],
    sub_regions: ["Bandra", "Juhu", "Andheri"],
    categories: ["Product", "Fashion"],
    is_featured: false,
    sub_status: "active",
    cover_url: img("photo-1611162616305-c69b3fa7fbe0"),
    portfolio: [
      img("photo-1611162616475-46b635cb6868"),
      img("photo-1611162616475-46b635cb6868"),
      img("photo-1550745165-9bc0b252726f"),
    ],
    rating: 4.7,
    review_count: 33,
    response_label: "Usually replies the same day",
    service_modes: ["edit"],
    edit_tagline: "Vertical reels & social polish",
    edit_bio:
      "Batch reels, product polish, and caption-ready cuts. Ideal if you already have footage and need a fast social engine.",
    edit_starting_price: 4500,
    edit_specialties: ["Reels / vertical", "Product polish"],
    edit_softwares: ["Premiere Pro", "CapCut", "After Effects"],
    turnaround_label: "3–5 reels per week typical",
    edit_portfolio: [
      img("photo-1611162616475-46b635cb6868"),
      img("photo-1611162616475-46b635cb6868"),
      img("photo-1550745165-9bc0b252726f"),
    ],
  },
  {
    id: "demo-bangalore",
    profile_id: "demo-bangalore-profile",
    full_name: "Bengaluru Studio (demo)",
    avatar_url: null,
    tagline: "Product photography and short films",
    bio: "Sample portfolio for the Bengaluru directory.",
    starting_price: 12000,
    cities: ["Bengaluru"],
    sub_regions: ["Indiranagar", "Koramangala", "HSR Layout"],
    categories: ["Product"],
    is_featured: false,
    sub_status: "active",
    cover_url: img("photo-1556910103-1c02745aae4d"),
    portfolio: [img("photo-1556910103-1c02745aae4d")],
    rating: 0,
    review_count: 0,
    response_label: "Demo listing",
    service_modes: ["shoot", "edit"],
    shoot_media: ["photo", "video"],
    edit_starting_price: 5000,
    edit_specialties: ["Product polish"],
    edit_portfolio: [img("photo-1556910103-1c02745aae4d")],
  },
];


/** Sample visual-CV data (demo only). */
const MOCK_CV: Record<string, CreatorCV> = {
  c1: {
    since_year: 2017,
    known_for: ["Wedding films", "Same-day teasers", "Candid portraits", "Destination weddings"],
    chapters: [
      {
        id: "c1-ch1",
        title: "Riya & Kabir",
        venue: "Taj Lands End, Bandra",
        date: "2026-02",
        note: "Three-day Gujarati–Punjabi wedding. Teaser delivered on the night.",
        images: [
          img("photo-1519741497674-611481863552"),
          img("photo-1606800052052-a08af7148866"),
          img("photo-1465495976277-4387d4b0b4c6"),
          img("photo-1520854221256-17451cc331bf"),
          img("photo-1511285560929-80b456fea0bc"),
        ],
      },
      {
        id: "c1-ch2",
        title: "Sana & Arjun",
        venue: "Royal Opera House, South Mumbai",
        date: "2025-12",
        note: "Intimate evening reception, 120 guests.",
        images: [
          img("photo-1529636798458-92182e662485"),
          img("photo-1583939003579-730e3918a45a"),
          img("photo-1591604466107-ec97de577aff"),
          img("photo-1469334031218-e382a71b716b"),
        ],
      },
      {
        id: "c1-ch3",
        title: "Monsoon pre-wedding",
        venue: "Marine Drive & Bandstand",
        date: "2025-07",
        images: [
          img("photo-1515886657613-9f3515b0c78f"),
          img("photo-1534528741775-53994a69daeb"),
          img("photo-1509631179647-0177331693ae"),
        ],
      },
    ],
    timeline: [
      { year: 2017, title: "Started assisting", detail: "Second photographer on 40+ Mumbai weddings" },
      { year: 2019, title: "Went independent", detail: "First solo wedding film, Juhu" },
      { year: 2022, title: "Destination work", detail: "Udaipur, Goa, Alibaug" },
      { year: 2025, title: "200th wedding", detail: "Same-day teaser on every booking since" },
    ],
    gear: ["Sony FX3", "Sony A7 IV", "DJI RS 3", "Sigma 35mm f/1.4", "Rode Wireless Pro"],
    clients: ["Taj Hotels", "Soho House", "WeddingSutra", "Vogue Weddings", "JW Marriott"],
    delivery_promise: "Teaser in 48 hours. Full film and gallery in 3 weeks.",
  },
  c2: {
    since_year: 2019,
    known_for: ["Low-light", "Nightclub recaps", "Brand nights"],
    timeline: [
      { year: 2019, title: "Resident at a Bandra club" },
      { year: 2023, title: "Festival season", detail: "NH7 side stages, brand activations" },
    ],
    clients: ["Bacardi", "Antisocial", "Kitty Su"],
    delivery_promise: "Selected photos the same night. Full set in two days.",
  },
};

/** Deterministic sample busy days in the next ~6 weeks (demo only). */
function demoBusyDates(id: string): string[] {
  const seed = id.split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const out: string[] = [];
  const today = new Date();
  for (let d = 1; d <= 42; d++) {
    if ((d * 7 + seed) % 5 === 0 || (d + seed) % 11 === 0) {
      const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
      out.push(
        `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`
      );
    }
  }
  return out;
}

function withPortfolio(c: CreatorSeed): CreatorCardModel {
  const shoot = itemsFromUrls(c.portfolio, "shoot", {
    category: c.categories[0],
    prefix: `${c.id}-s`,
  });
  const edit = itemsFromUrls(c.edit_portfolio ?? [], "edit", {
    category: c.edit_specialties?.[0] ?? c.categories[0],
    prefix: `${c.id}-e`,
  });
  // Extra showcase pieces so galleries feel fuller than 3 thumbs
  const extraShoot = itemsFromUrls(
    [c.cover_url, c.portfolio[0], c.portfolio[1] ?? c.portfolio[0]].filter(
      Boolean
    ) as string[],
    "shoot",
    { featuredCount: 0, prefix: `${c.id}-xs`, category: c.categories[0] }
  ).map((w, i) => ({ ...w, sort_order: 10 + i, is_featured: false }));

  const works = mergeWorks(shoot, edit, extraShoot);
  const slug = c.full_name.toLowerCase().replace(/[^a-z]+/g, "");
  const category_prices = syncCategoryPrices(
    c.categories,
    Object.fromEntries(
      c.categories.map((cat) => [cat, c.starting_price || 10000])
    ),
    "shoot"
  );
  const base: CreatorCardModel = {
    ...c,
    works,
    links: {
      portfolio_url: `https://${slug}.example.studio`,
      instagram_url: `https://instagram.com/${slug}`,
      showreel_url: "https://youtube.com/watch?v=dQw4w9WgXcQ",
    },
    listing_status: "published",
    quality_score: 0,
    category_prices,
  };
  base.pricing_packages = ensurePackages(base).map((pkg) =>
    pkg.mode === "shoot" && !pkg.medium && (c.shoot_media?.length ?? 0) > 1
      ? { ...pkg, medium: "both" }
      : pkg,
  );
  base.handle = c.handle ?? slug;
  base.instagram_handle = c.instagram_handle ?? slug;
  base.website_url = c.website_url ?? null;
  base.event_gallery_url =
    c.event_gallery_url ?? `https://${slug}.pixieset.com/full-event/`;
  base.busy_dates = c.busy_dates ?? demoBusyDates(c.id);
  base.availability_confirmed_at = c.id === "c2" ? null : new Date(DEMO_NOW).toISOString();
  // Keep one expired showcase available for demoing direct visits.
  const trialLength = TRIAL_SECONDS * 1000;
  const trialStart = DEMO_NOW - (c.id === "c1" ? 2 * trialLength : trialLength / 5);
  base.published_at = new Date(trialStart).toISOString();
  base.trial_ends_at = new Date(trialStart + trialLength).toISOString();
  base.paid_until = null;
  base.cv = MOCK_CV[c.id] ?? null;
  return { ...base, quality_score: computeQualityScore(base) };
}

const DEMO_NOW = Date.now();

export const MOCK_CREATORS: CreatorCardModel[] =
  MOCK_CREATORS_RAW.map(withPortfolio);

export function getPublishedCreators() {
  const now = Date.now();
  return MOCK_CREATORS.filter((creator) => creatorIsListed(creator, now));
}

export const MOCK_JOBS: JobBrief[] = [
  {
    id: "j1",
    title: "Nightclub photographer for a 3-hour private night",
    description:
      "Need a low-light stills photographer for a private guestlist night at a Bandra club. Deliver about 50 edited images within 48 hours.",
    location: "Bandra",
    event_date: "2026-08-22",
    category: "Nightclub",
    budget_hint: "₹10k–15k",
    created_at: "2026-08-06T10:00:00Z",
    cover_url: img("photo-1514525253161-7a46d19cd819", 900),
    client_name: "Guestlist Co.",
    brief_type: "shoot",
  },
  {
    id: "j2",
    title: "Wedding reception coverage — half day",
    description:
      "Reception at a South Mumbai venue. One lead photographer preferred; second photographer optional for guest candids. Teaser reel is a plus.",
    location: "South Mumbai",
    event_date: "2026-09-14",
    category: "Wedding",
    budget_hint: "₹25k–40k",
    created_at: "2026-08-05T14:30:00Z",
    cover_url: img("photo-1519741497674-611481863552", 900),
    client_name: "Mehta Wedding",
    brief_type: "full_package",
  },
  {
    id: "j3",
    title: "Corporate summit multi-cam (full day)",
    description:
      "Full-day conference near BKC. Please cover the talks and panels, and make a highlight reel. Please share a sample from a company event.",
    location: "Worli",
    event_date: "2026-08-28",
    category: "Corporate",
    budget_hint: "₹30k+",
    created_at: "2026-08-04T09:15:00Z",
    cover_url: img("photo-1540575467063-178a50c2df87", 900),
    client_name: "Northline Events",
    brief_type: "shoot",
  },
  {
    id: "j4",
    title: "Edit-only: 8-hour wedding film + teaser",
    description:
      "Footage already shot (two cameras). Need a 6–8 min film, colour, and a 60s teaser. Drive link ready after kickoff.",
    location: "Remote / Mumbai",
    event_date: "2026-08-30",
    category: "Wedding",
    budget_hint: "₹12k–20k",
    created_at: "2026-08-07T11:00:00Z",
    cover_url: img("photo-1574717024653-61fd2cf4d44d", 900),
    client_name: "S. & A. Couples",
    brief_type: "edit",
  },
  {
    id: "j5",
    title: "Luxury flat walkthrough reel",
    description:
      "2BHK in Powai. Need a 60–90s vertical reel plus about 10 stills for the listing. Gimbal required.",
    location: "Powai",
    event_date: "2026-08-12",
    category: "Real Estate",
    budget_hint: "₹6k–10k",
    created_at: "2026-08-07T08:00:00Z",
    cover_url: img("photo-1600596542815-ffad4c1539a9", 900),
    client_name: "Harbour Homes",
    brief_type: "full_package",
  },
  {
    id: "j6",
    title: "Batch reels edit — F&B brand (edit only)",
    description:
      "We have raw iPhone + mirrorless clips. Need 6 vertical reels with captions for a café launch week.",
    location: "Remote",
    event_date: "2026-08-20",
    category: "Product",
    budget_hint: "₹8k–12k",
    created_at: "2026-08-08T09:00:00Z",
    cover_url: img("photo-1611162616305-c69b3fa7fbe0", 900),
    client_name: "Coastal Cup",
    brief_type: "edit",
  },
];

export function getCreatorById(id: string) {
  return MOCK_CREATORS.find((c) => c.id === id) ?? null;
}
