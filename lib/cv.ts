import type { CreatorCardModel, CreatorCV, WorkChapter } from "@/lib/types";
import { worksForMode } from "@/lib/portfolio";
import { DEFAULT_SPLIT } from "@/lib/payment-split";
import { LISTING_PLAN } from "@/lib/plans";

/** Chapters: explicit CV chapters, else group works by event/category. */
export function chaptersFor(c: CreatorCardModel): WorkChapter[] {
  if (c.cv?.chapters?.length) return c.cv.chapters;
  const modes = c.service_modes.includes("shoot") ? (["shoot"] as const) : (["edit"] as const);
  const works = worksForMode(c.works, modes[0]);
  const groups = new Map<string, string[]>();
  for (const w of works) {
    const key = w.category || c.categories[0] || "Selected work";
    const arr = groups.get(key) ?? [];
    if (!arr.includes(w.url)) arr.push(w.url);
    groups.set(key, arr);
  }
  return Array.from(groups.entries()).map(([title, images], i) => ({
    id: `auto-${i}`,
    title,
    venue: c.sub_regions[i] ?? c.sub_regions[0],
    images,
  }));
}

export function yearsActive(cv: CreatorCV | null | undefined, now = new Date()) {
  if (!cv?.since_year) return null;
  return Math.max(1, now.getFullYear() - cv.since_year);
}

export function deliveryPromise(c: CreatorCardModel) {
  return (
    c.cv?.delivery_promise ||
    c.turnaround_label ||
    "Delivery timeline agreed in the brief."
  );
}

export function splitFor(c: CreatorCardModel) {
  return c.payment_split?.length ? c.payment_split : DEFAULT_SPLIT;
}

/** Default FAQ, overridable per creator. */
export function faqFor(c: CreatorCardModel) {
  if (c.cv?.faq?.length) return c.cv.faq;
  const first = c.full_name.split(" ")[0];
  return [
    {
      q: `How do I book ${first}?`,
      a: "Send a brief with your date and what you need. If they can take it, they WhatsApp you directly. Your number is only shared once they accept.",
    },
    {
      q: "Does ROLLR take a cut?",
      a: "No. 0% commission. You agree the final price and pay the creator directly.",
    },
    {
      q: "Do they travel outside Mumbai?",
      a: `${first} works across ${c.sub_regions.slice(0, 3).join(", ") || "Mumbai"}. Mention outstation dates in your brief; travel is quoted separately.`,
    },
    {
      q: "How are reviews verified?",
      a: "Reviews can only be left through a private link sent after a brief was accepted on ROLLR, so every review marked “Booked through ROLLR” is from a real client.",
    },
  ];
}

export const LIST_CTA = `Made on ROLLR — list your work free for ${LISTING_PLAN.freeDays === 14 ? "2 weeks" : `${LISTING_PLAN.freeDays} days`}`;
