import type { SupabaseClient } from "@supabase/supabase-js";

export type MyProfile = {
  full_name: string | null;
  role: string | null;
  recruiter_sub_status: string | null;
  email: string | null;
  phone: string | null;
};

/**
 * Own profile incl. contact fields. Contact columns are not selectable by
 * client roles (00023), so they come from the my_contact() RPC.
 */
export async function fetchMyProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<MyProfile | null> {
  const [{ data: row }, { data: contact }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, role, recruiter_sub_status")
      .eq("id", userId)
      .maybeSingle(),
    supabase.rpc("my_contact"),
  ]);
  if (!row) return null;
  const c = (Array.isArray(contact) ? contact[0] : contact) as
    | { email?: string | null; phone?: string | null }
    | null;
  return {
    full_name: (row as { full_name?: string }).full_name ?? null,
    role: (row as { role?: string }).role ?? null,
    recruiter_sub_status:
      (row as { recruiter_sub_status?: string }).recruiter_sub_status ?? null,
    email: c?.email ?? null,
    phone: c?.phone ?? null,
  };
}
