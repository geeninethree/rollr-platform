import type { CreatorCardModel, CreatorCV, WorkChapter } from "@/lib/types";
import { worksForMode } from "@/lib/portfolio";
import { DEFAULT_SPLIT } from "@/lib/payment-split";
import { LAUNCH_FREE, TRIAL_DAYS } from "@/lib/plans";

/** Chapters: explicit CV chapters, else group works by event/category. */
export function chaptersFor(c: CreatorCardModel): WorkChapter[] {
  if (c.cv?.chapters?.length) return c.cv.chapters;
  const mode = c.portfolio_rule_id === "edit" || !c.service_modes.includes("shoot") ? "edit" : "shoot";
  const works = worksForMode(c.works, mode).filter((work) => work.url);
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
    "Agree on a delivery date when you book."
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
      a: "Send your date and what you need. If they accept your enquiry, they’ll message you on WhatsApp.",
    },
    {
      q: "Does ROLLR take a cut?",
      a: "No. ROLLR takes 0% commission. Agree on a price and pay them directly.",
    },
    {
      q: "Do they travel for work?",
      a: `${first} works in ${c.sub_regions.slice(0, 3).join(", ") || c.cities.join(", ")}. Include the location in your enquiry so they can quote for travel.`,
    },
    {
      q: "How are reviews verified?",
      a: "Clients can leave a review from their enquiry once they confirm the booking.",
    },
  ];
}

export const LIST_CTA = LAUNCH_FREE ? "Made on ROLLR: list your work free during launch" : `Made on ROLLR — list your work free for ${TRIAL_DAYS} days`;
