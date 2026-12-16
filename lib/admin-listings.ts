import type { SupabaseClient } from "@supabase/supabase-js";
import { markReferralEarnedOnPublish } from "@/lib/referrals";
import type { ListingStatus, SubscriptionStatus } from "@/lib/types";

export type AdminListingRow = {
  id: string;
  profile_id: string;
  tagline: string | null;
  listing_status: ListingStatus;
  sub_regions: string[] | null;
  categories: string[] | null;
  created_at?: string;
  sub_status: SubscriptionStatus | null;
  paid_until: string | null;
  trialReview?: { matched_fields: string[]; matched_ids: string[] };
  profiles: {
    full_name: string;
    email: string;
  } | null;
};

export async function fetchListingsByStatus(
  supabase: SupabaseClient,
  status: ListingStatus | "all" | "previously_published" = "pending_review"
): Promise<{ rows: AdminListingRow[]; error?: string }> {
  let q = supabase
    .from("creator_profiles")
    .select(
      `
      id,
      profile_id,
      tagline,
      listing_status,
      sub_regions,
      categories,
      created_at,
      sub_status,
      paid_until,
      profiles ( full_name )
    `
    )
    .order("created_at", { ascending: false });

  if (status === "previously_published") {
    q = q.not("published_at", "is", null);
  } else if (status !== "all") {
    q = q.eq("listing_status", status);
  }

  const { data, error } = await q;
  if (error) return { rows: [], error: error.message };
  const rows = (data || []) as unknown as AdminListingRow[];
  // Contact emails are not selectable directly (00023); admin-only RPC.
  const ids = rows.map((r) => r.profile_id);
  if (ids.length) {
    const { data: emails } = await supabase.rpc("admin_profile_emails", { p_ids: ids });
    const byId = new Map(((emails || []) as { id: string; email: string }[]).map((e) => [e.id, e.email]));
    rows.forEach((r) => {
      if (r.profiles) r.profiles.email = byId.get(r.profile_id) || "";
    });
  }
  if (status === "pending_review" && rows.length) {
    const { data: reviews, error: reviewError } = await supabase.from("creator_trial_reviews")
      .select("creator_id, matched_fields, matched_ids").in("creator_id", rows.map((row) => row.id)).is("approved_at", null);
    if (reviewError) return { rows, error: reviewError.message };
    for (const row of rows) row.trialReview = reviews?.find((review) => review.creator_id === row.id);
  }
  return { rows };
}

export async function setListingStatus(
  supabase: SupabaseClient,
  listingId: string,
  status: ListingStatus,
  duplicateReason?: string
): Promise<{ ok: boolean; error?: string }> {
  if (status === "published") {
    const { data: profileId, error } = await supabase.rpc("admin_publish_creator", {
      p_creator_id: listingId,
      p_duplicate_reason: duplicateReason ?? null,
    });
    if (error) return { ok: false, error: error.message };
    if (!profileId) return { ok: false, error: "Possible duplicate. Review the match before approving a free trial." };
    await markReferralEarnedOnPublish(supabase, profileId as string);
    return { ok: true };
  }

  const { data, error } = await supabase
    .from("creator_profiles")
    .update({ listing_status: status })
    .eq("id", listingId)
    .select("profile_id")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return data ? { ok: true } : { ok: false, error: "Listing not found." };
}

export async function correctCreatorPayment(
  supabase: SupabaseClient, listingId: string, paidUntil: string | null, reason: string
) {
  const { error } = await supabase.rpc("correct_creator_payment", {
    p_creator_id: listingId, p_paid_until: paidUntil, p_reason: reason,
  });
  return error?.message;
}

export async function recordCreatorPayment(
  supabase: SupabaseClient,
  listingId: string,
  paidUntil: string
): Promise<{ paidUntil?: string; error?: string }> {
  const { data, error } = await supabase.rpc("record_creator_payment", {
    p_creator_id: listingId,
    p_paid_until: paidUntil,
  });
  return error ? { error: error.message } : { paidUntil: data as string };
}
