export type UserRole = "creator" | "client" | "recruiter";
export type SubscriptionStatus = "inactive" | "active" | "past_due";

/** What a creator offers on ROLLR */
export type ServiceMode = "shoot" | "edit";

/** What a creator shoots when service_modes includes "shoot". */
export type ShootMedium = "photo" | "video";

/** Client brief intent */
export type BriefType = "shoot" | "edit" | "full_package";

export type InquiryStatus = "pending" | "accepted" | "declined" | "expired";

/** Vetting pipeline (local/mock until Supabase) */
export type ListingStatus =
  | "draft"
  | "pending_review"
  | "published"
  | "rejected";

export type PortfolioMediaType = "image" | "video";
export type PortfolioRole = "shoot" | "edit" | "both";

export type PortfolioItem = {
  id: string;
  url: string;
  media_type: PortfolioMediaType;
  /** External video (YouTube/Vimeo) when media_type is video */
  video_url?: string | null;
  title?: string;
  caption?: string;
  category?: string;
  role: PortfolioRole;
  is_featured: boolean;
  sort_order: number;
};

export type ExternalLinks = {
  portfolio_url?: string | null;
  instagram_url?: string | null;
  showreel_url?: string | null;
};

export type Profile = {
  id: string;
  updated_at: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
};

export type CreatorProfile = {
  id: string;
  profile_id: string;
  bio: string | null;
  starting_price: number;
  cities: string[];
  sub_regions: string[];
  categories: string[];
  is_featured: boolean;
  sub_status: SubscriptionStatus;
  created_at: string;
};

/** Public creator fields. Contact details live on the private profile. */
export type CreatorCardModel = {
  is_sample?: boolean;
  id: string;
  profile_id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  starting_price: number;
  cities: string[];
  sub_regions: string[];
  categories: string[];
  is_featured: boolean;
  sub_status: SubscriptionStatus;
  cover_url: string;
  /** @deprecated prefer works — kept for simple URL lists */
  portfolio: string[];
  tagline: string;
  rating: number;
  review_count: number;
  response_label: string;
  service_modes: ServiceMode[];
  /** Photo and/or video for shoot work. Missing = ["photo"]. */
  shoot_media?: ShootMedium[];
  edit_tagline?: string;
  edit_bio?: string;
  edit_starting_price?: number;
  edit_specialties?: string[];
  edit_softwares?: string[];
  turnaround_label?: string;
  /** @deprecated prefer works with role edit */
  edit_portfolio?: string[];
  /** Full portfolio showcase */
  works: PortfolioItem[];
  links: ExternalLinks;
  listing_status: ListingStatus;
  /** 0–100 quality score for ranking / vetting UX */
  quality_score: number;
  /**
   * Starting package price per category (INR), e.g. { Wedding: 25000 }.
   * Derived from pricing_packages when present. Not hourly.
   */
  pricing_packages?: import("@/lib/pricing").PricingPackage[];
  /** Free-text notes (deposit, travel, inclusions). */
  pricing_notes?: string | null;
  /**
   * Starting package price per category (INR), e.g. { Wedding: 25000 }.
   * Not hourly — package floor for that job type.
   */
  category_prices: Record<string, number>;

  /* ── Showcase page (/@handle) ─────────────────────────────── */
  /** Short public handle for rollr.in/@handle. */
  handle?: string;
  /** Bare Instagram handle (no @). IG or website required to publish. */
  instagram_handle?: string | null;
  website_url?: string | null;
  /** One full event gallery link (required to publish). */
  event_gallery_url?: string | null;
  /** ISO dates (YYYY-MM-DD) the creator marked as booked. Public: dates only. */
  busy_dates?: string[];
  availability_confirmed_at?: string | null;
  /** Suggested payment split shown on the page and on bookings. */
  payment_split?: import("@/lib/payment-split").SplitPart[] | null;
  /** Portfolio rule the uploads were checked against. */
  portfolio_rule_id?: string | null;
  /** When the listing first went live (free-period clock). */
  published_at?: string | null;
  trial_ends_at?: string | null;
  paid_until?: string | null;
  /** Optional visual-CV fields (never block publish). */
  cv?: CreatorCV | null;
};

/** One event shown as a cinematic chapter on the showcase page. */
export type WorkChapter = {
  id: string;
  title: string;
  venue?: string;
  /** YYYY-MM or YYYY-MM-DD */
  date?: string;
  images: string[];
  note?: string;
};

export type TimelineEntry = { year: number; title: string; detail?: string };

export type CreatorCV = {
  /** Year they started working professionally. */
  since_year?: number | null;
  known_for?: string[];
  chapters?: WorkChapter[];
  timeline?: TimelineEntry[];
  gear?: string[];
  clients?: string[];
  /** Delivery promise in plain words, e.g. "Sneak peeks in 48h, full gallery in 3 weeks". */
  delivery_promise?: string | null;
  faq?: { q: string; a: string }[];
};

export type JobBrief = {
  id: string;
  title: string;
  description: string;
  location: string;
  event_date: string;
  category: string;
  budget_hint?: string;
  created_at: string;
  cover_url: string;
  client_name: string;
  brief_type: BriefType;
};

export type SearchFilters = {
  /** Free-text: name, tagline, area, category */
  query: string;
  locations: string[];
  eventDate: string;
  categories: string[];
  proOnly: boolean;
  under15k: boolean;
  alsoEdits: boolean;
  alsoShoots: boolean;
  /** Only creators not marked busy on Sat or Sun this weekend. */
  freeWeekend?: boolean;
  /** Budget band id from lib/budget.ts; hides creators whose starts-from is above it. */
  budgetBand?: string;
};

export type Inquiry = {
  id: string;
  creator_id: string;
  creator_name: string;
  client_name: string;
  client_whatsapp: string;
  client_email?: string;
  client_verified?: boolean;
  client_user_id?: string | null;
  client_confirmed_at?: string | null;
  brief_type: BriefType;
  event_date: string;
  location: string;
  category: string;
  budget?: string;
  message: string;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
};

export type SendBriefInput = {
  creator_id: string;
  creator_name: string;
  client_name: string;
  client_whatsapp: string;
  client_email?: string;
  brief_type: BriefType;
  event_date: string;
  location: string;
  category: string;
  budget?: string;
  message: string;
  default_brief_type?: BriefType;
};

/** Publish requirements (shown to creators; enforced in studio demo) */
export type QualityCheck = {
  id: string;
  label: string;
  ok: boolean;
  required: boolean;
};
