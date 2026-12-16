import type { SupabaseClient } from "@supabase/supabase-js";

export type Review = {
  id: string;
  creator_id: string;
  inquiry_id: string | null;
  client_name: string;
  rating: number;
  body: string | null;
  is_success_story: boolean;
  success_quote: string | null;
  status: "pending" | "published" | "hidden";
  created_at: string;
};

export async function fetchPublishedReviews(
  supabase: SupabaseClient,
  creatorId: string,
  limit = 20
): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, creator_id, inquiry_id, client_name, rating, body, is_success_story, success_quote, status, created_at"
    )
    .eq("creator_id", creatorId)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as Review[];
}

export async function fetchSuccessStories(
  supabase: SupabaseClient,
  creatorId: string,
  limit = 5
): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select(
      "id, creator_id, inquiry_id, client_name, rating, body, is_success_story, success_quote, status, created_at"
    )
    .eq("creator_id", creatorId)
    .eq("status", "published")
    .eq("is_success_story", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as Review[];
}
