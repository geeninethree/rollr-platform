/**
 * Listing plan config. Single source of truth for price + free period.
 * No billing integration yet: this only drives plan state and UI copy.
 */
export const LISTING_PLAN = {
  /** Free days every new creator gets from first publish. */
  freeDays: 14,
  /** Monthly price in INR after the free period. */
  price: 299,
  currency: "INR",
  /**
   * Keep the free period running until the creator has received at least
   * one real brief (so nobody pays before ROLLR has sent them work).
   */
  extendUntilFirstBrief: true,
  /** No card needed to start. */
  cardRequired: false,
} as const;

/** Old upsells kept off the UI. Flip to re-enable later. */
export const FEATURE_FLAGS = {
  recruiterPlan: false, // ₹399 recruiter tier
  referralCredits: false, // ₹50 referral credits
} as const;

export type PlanState =
  | { kind: "free"; daysLeft: number; endsOn: Date; extendedForBrief: boolean }
  | { kind: "due"; price: number }
  | { kind: "not_listed" };

const DAY = 24 * 60 * 60 * 1000;

export function planState(input: {
  publishedAt?: string | Date | null;
  briefsReceived: number;
  now?: Date;
}): PlanState {
  if (!input.publishedAt) return { kind: "not_listed" };
  const now = input.now ?? new Date();
  const start = new Date(input.publishedAt);
  const endsOn = new Date(start.getTime() + LISTING_PLAN.freeDays * DAY);
  const daysLeft = Math.ceil((endsOn.getTime() - now.getTime()) / DAY);
  if (daysLeft > 0) {
    return { kind: "free", daysLeft, endsOn, extendedForBrief: false };
  }
  if (LISTING_PLAN.extendUntilFirstBrief && input.briefsReceived < 1) {
    return { kind: "free", daysLeft: 0, endsOn, extendedForBrief: true };
  }
  return { kind: "due", price: LISTING_PLAN.price };
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Plain copy, no hard sell. */
export const PLAN_COPY = {
  short: `Free for ${LISTING_PLAN.freeDays === 14 ? "2 weeks" : `${LISTING_PLAN.freeDays} days`}. No card needed.`,
  long: `Free for ${LISTING_PLAN.freeDays === 14 ? "2 weeks" : `${LISTING_PLAN.freeDays} days`}, then ${inr(LISTING_PLAN.price)}/month.${
    LISTING_PLAN.extendUntilFirstBrief
      ? " If you haven’t had a real brief by then, it stays free until you do."
      : ""
  } 0% commission on every job.`,
  price: `${inr(LISTING_PLAN.price)}/month`,
};

export function planStatusLine(s: PlanState): string {
  switch (s.kind) {
    case "not_listed":
      return PLAN_COPY.short;
    case "free":
      return s.extendedForBrief
        ? "Still free: we’ll start billing only after your first real brief."
        : `Free listing · ${s.daysLeft} day${s.daysLeft === 1 ? "" : "s"} left`;
    case "due":
      return `Listing is ${PLAN_COPY.price}. No commission on jobs.`;
  }
}
