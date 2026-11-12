import { cache } from "react";
import { DEMO_DATA } from "@/lib/demo";
import { fetchCreatorByHandle } from "@/lib/directory";
import { MOCK_CREATORS } from "@/lib/mock-data";
import { fetchPublishedReviews, type Review } from "@/lib/reviews";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { CreatorCardModel } from "@/lib/types";

export type VerifiedReview = Review & { verified: boolean };

const DEMO_REVIEWS: Omit<VerifiedReview, "creator_id">[] = [
  {
    id: "r1",
    inquiry_id: "demo-inq-1",
    client_name: "Riya S.",
    client_email: null,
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
    client_email: null,
    rating: 5,
    body: "Booked through ROLLR for our reception. Delivered a week early.",
    is_success_story: false,
    success_quote: null,
    status: "published",
    created_at: "2025-12-28T10:00:00Z",
    verified: true,
  },
];

/** Loads a creator for the public showcase (/@handle). Cached per request. */
export const loadShowcase = cache(async (handle: string) => {
  const h = handle.toLowerCase().replace(/^@/, "");
  const supabase = getSupabaseServerClient();
  let creator: CreatorCardModel | null = null;
  let reviews: VerifiedReview[] = [];
  if (supabase) {
    const res = await fetchCreatorByHandle(supabase, h);
    creator = res.creator;
    if (creator) {
      const raw = await fetchPublishedReviews(supabase, creator.id, 12);
      // Verified = tied to an accepted ROLLR brief (token flow). Others hidden.
      reviews = raw
        .filter((r) => Boolean(r.inquiry_id))
        .map((r) => ({ ...r, verified: true }));
    }
  }
  if (!creator && DEMO_DATA) {
    creator = MOCK_CREATORS.find((c) => c.handle === h || c.id === h) ?? null;
    if (creator) {
      reviews =
        creator.review_count > 0
          ? DEMO_REVIEWS.map((r) => ({ ...r, creator_id: creator!.id }))
          : [];
    }
  }
  return { creator, reviews };
});

export function siteOrigin() {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://rollrgigs.vercel.app"
  );
}

export function showcasePath(handle: string) {
  return `/@${handle}`;
}
