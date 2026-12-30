import { cache } from "react";
import { DEMO_DATA } from "@/lib/demo";
import { fetchCreatorByHandle } from "@/lib/directory";
import { creatorIsDiscoverable, creatorIsListed } from "@/lib/plans";
import { MOCK_CREATORS } from "@/lib/mock-data";
import { demoOnboardingCreator } from "@/lib/onboarding-demo";
import { fetchPublishedReviews, type Review } from "@/lib/reviews";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import type { CreatorCardModel } from "@/lib/types";

export type VerifiedReview = Review & { verified: boolean };

const DEMO_REVIEWS: Omit<VerifiedReview, "creator_id">[] = [
  {
    id: "r1",
    inquiry_id: "demo-inq-1",
    client_name: "Riya S.",
    rating: 5,
    body: "Calm on the day, invisible during the pheras, and the teaser was on our phones before the last guest left.",
    is_success_story: true,
    success_quote: null,
    status: "published",
    created_at: "2026-02-20T10:00:00Z",
    verified: true,
  },
  {
    id: "r2",
    inquiry_id: "demo-inq-2",
    client_name: "Karan M.",
    rating: 5,
    body: "Booked through ROLLR for our reception. Delivered a week early.",
    is_success_story: false,
    success_quote: null,
    status: "published",
    created_at: "2025-12-28T10:00:00Z",
    verified: true,
  },
];

/** Public creator data shared by the page, metadata and image routes. */
export const loadShowcaseCreator = cache(async (handle: string): Promise<{ creator: CreatorCardModel | null; isDemo: boolean; acceptingBriefs: boolean }> => {
  const h = handle.toLowerCase().replace(/^@/, "");
  const supabase = getSupabasePublicClient();
  if (supabase) {
    const { creator } = await fetchCreatorByHandle(supabase, h);
    if (creator) return { creator, isDemo: false, acceptingBriefs: creatorIsListed(creator) };
  }
  if (DEMO_DATA) {
    const sample = demoOnboardingCreator(h) ?? MOCK_CREATORS.find((c) => c.handle === h || c.id === h);
    if (sample) return { creator: sample, isDemo: true, acceptingBriefs: creatorIsDiscoverable(sample) };
  }
  return { creator: null, isDemo: false, acceptingBriefs: false };
});

export async function loadShowcase(handle: string) {
  const { creator, isDemo, acceptingBriefs } = await loadShowcaseCreator(handle);
  let reviews: VerifiedReview[] = [];
  if (creator && isDemo && creator.review_count > 0) {
    reviews = DEMO_REVIEWS.map((review) => ({ ...review, creator_id: creator.id }));
  } else if (creator && !isDemo) {
    const supabase = getSupabasePublicClient();
    if (supabase) {
      const raw = await fetchPublishedReviews(supabase, creator.id, 12);
      reviews = raw.filter((review) => Boolean(review.inquiry_id)).map((review) => ({ ...review, verified: true }));
    }
  }
  return { creator, reviews, isDemo, acceptingBriefs };
}

export { siteOrigin } from "@/lib/site";

export function showcasePath(handle: string) {
  return `/@${encodeURIComponent(handle)}`;
}
