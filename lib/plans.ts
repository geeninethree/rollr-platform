import type { ListingStatus, SubscriptionStatus } from "@/lib/types";

// Coordinate with public.app_settings.launch_free. See docs/launch-free.md.
export const LAUNCH_FREE = true;

export const TRIAL_DAYS = 15;
export const EARLY_TRIAL_DAYS = 30;
export const EARLY_TRIAL_CREATORS = 10;
export const GRACE_DAYS = 2;
export const LISTING_PLANS = [
  { id: "monthly", label: "Monthly", price: 299, interval: "month" },
  { id: "yearly", label: "Yearly", price: 1999, interval: "year" },
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;
export const TRIAL_SECONDS = TRIAL_DAYS * DAY_MS / 1000;

/** Old upsells kept off the UI. Flip to re-enable later. */
export const FEATURE_FLAGS = {
  recruiterPlan: false,
  referralCredits: false,
} as const;

export type ListingAccess = {
  listing_status: ListingStatus;
  sub_status: SubscriptionStatus | null;
  trial_ends_at?: string | null;
  paid_until?: string | null;
};

export function planState(listing: ListingAccess, now = Date.now()) {
  if (listing.listing_status !== "published") return { kind: "not_listed" } as const;
  const paidUntil = Date.parse(listing.paid_until ?? "");
  if (listing.sub_status === "active" && paidUntil > now) {
    return { kind: "paid" } as const;
  }
  const trialEndsAt = Date.parse(listing.trial_ends_at ?? "");
  if (trialEndsAt > now) {
    return { kind: "free", daysLeft: Math.ceil((trialEndsAt - now) / DAY_MS) } as const;
  }

  const endedAt = Math.max(
    Number.isNaN(trialEndsAt) ? -Infinity : trialEndsAt,
    Number.isNaN(paidUntil) ? -Infinity : paidUntil,
  );
  const graceEndsAt = endedAt + GRACE_DAYS * DAY_MS;
  if (endedAt <= now && now < graceEndsAt) {
    return {
      kind: "grace",
      daysLeft: Math.ceil((graceEndsAt - now) / DAY_MS),
      after: endedAt === paidUntil ? "paid" : "trial",
    } as const;
  }
  return { kind: "due" } as const;
}

/** Matches the database rule for accepting real enquiries. */
export function creatorIsListed(listing: ListingAccess, now = Date.now()) {
  if (LAUNCH_FREE) return listing.listing_status === "published";
  const { kind } = planState(listing, now);
  return kind === "free" || kind === "paid" || kind === "grace";
}

export function creatorIsDiscoverable(listing: ListingAccess, now = Date.now()) {
  return creatorIsListed(listing, now);
}

export const NOT_TAKING_BOOKINGS = "Not taking bookings right now.";

function formatAmount(price: number) {
  return `₹${price.toLocaleString("en-IN")}`;
}

export const LISTING_PLAN_OPTIONS = LISTING_PLANS.map((plan) => ({
  ...plan,
  amount: formatAmount(plan.price),
}));

const [monthly, yearly] = LISTING_PLAN_OPTIONS;
const prices = `${monthly.amount} a month or ${yearly.amount} a year`;
const short = `Free for ${TRIAL_DAYS} days. No card needed.`;
const early = `The first ${EARLY_TRIAL_CREATORS} published profiles get ${EARLY_TRIAL_DAYS} days free.`;
const promise = "No middlemen, zero commission.";

const launch = "Listing is free during launch. No card or payment needed.";

export const PLAN_COPY = {
  short: LAUNCH_FREE ? launch : short,
  early,
  long: LAUNCH_FREE ? `${launch} ${promise}` : `${short} The trial starts when your listing goes live. ${early} After the trial, choose ${prices}. ${promise}`,
  prices,
  promise,
  listing: LAUNCH_FREE ? launch : `${short} Then ${prices}.`,
  yearlySaving: `Save ${formatAmount(monthly.price * 12 - yearly.price)} over 12 monthly payments`,
  onlinePayment: "Online payments aren’t available yet.",
};
