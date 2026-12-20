import type { ListingStatus, SubscriptionStatus } from "@/lib/types";

export const TRIAL_DAYS = 15;
export const EARLY_TRIAL_DAYS = 30;
export const EARLY_TRIAL_CREATORS = 10;
export const GRACE_DAYS = 2;
export const LISTING_PLAN = {
  price: 299,
  currency: "INR",
} as const;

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

export function creatorIsListed(listing: ListingAccess, now = Date.now()) {
  const { kind } = planState(listing, now);
  return kind === "free" || kind === "paid" || kind === "grace";
}

export const NOT_TAKING_BOOKINGS = "Not taking bookings right now.";

const amount = `₹${LISTING_PLAN.price.toLocaleString("en-IN")}`;
export const PLAN_COPY = {
  short: `Free for ${TRIAL_DAYS} days. No card needed.`,
  early: `The first ${EARLY_TRIAL_CREATORS} creators to go live get ${EARLY_TRIAL_DAYS} days free.`,
  long: `Your listing is free for ${TRIAL_DAYS} days, or ${EARLY_TRIAL_DAYS} days for the first ${EARLY_TRIAL_CREATORS} creators to go live. After that, the listing costs ${amount} a month. ROLLR never takes a cut of your bookings.`,
  price: `${amount}/month`,
  monthly: `${amount} a month`,
  amount,
};
