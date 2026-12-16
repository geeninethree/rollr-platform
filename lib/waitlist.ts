import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Waitlist tracks:
 * - shoot | edit | both → creators (listing waitlist)
 * - recruiter → multi-job board interest (₹399)
 * - hire → general hiring interest (optional)
 */
export type WaitlistRole =
  | "shoot"
  | "edit"
  | "both"
  | "recruiter"
  | "hire";

export type WaitlistStatus = "pending" | "contacted" | "approved" | "rejected";

export type WaitlistSignup = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: WaitlistRole;
  primary_category: string | null;
  notes: string | null;
  status: WaitlistStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type WaitlistInput = {
  full_name: string;
  email: string;
  phone?: string;
  role: WaitlistRole;
  primary_category?: string;
  notes?: string;
};

export function waitlistRoleLabel(role: string): string {
  switch (role) {
    case "shoot":
      return "Photographer";
    case "edit":
      return "Editor";
    case "both":
      return "Photographer + editor";
    case "recruiter":
      return "Recruiter (multi-job · ₹399)";
    case "hire":
      return "Client / hiring";
    default:
      return role;
  }
}

export async function submitWaitlist(
  supabase: SupabaseClient,
  input: WaitlistInput
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const payload = {
    id: crypto.randomUUID(),
    full_name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim() || null,
    role: input.role,
    primary_category: input.primary_category?.trim() || null,
    notes: input.notes?.trim() || null,
    status: "pending" as const,
  };

  if (!payload.full_name || !payload.email) {
    return { ok: false, error: "Name and email are required." };
  }

  const { error } = await supabase.from("waitlist_signups").insert(payload);

  if (error) {
    const msg = error.message || "Could not save interest";
    if (msg.includes("RATE_LIMIT")) {
      return {
        ok: false,
        error: "Too many attempts from this email. Please try again in an hour.",
      };
    }
    if (
      msg.toLowerCase().includes("relation") ||
      msg.toLowerCase().includes("does not exist") ||
      msg.toLowerCase().includes("schema") ||
      msg.toLowerCase().includes("check")
    ) {
      console.warn("[rollr] waitlist schema error:", msg);
      return {
        ok: false,
        error: "Couldn’t save your interest right now. Please try again later.",
      };
    }
    return {
      ok: false,
      error:
        msg.length > 120
          ? "Couldn’t save your interest. Please try again."
          : msg,
    };
  }

  void fetch("/api/notify/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: payload.id }),
    keepalive: true,
  }).catch(() => undefined);

  return { ok: true, id: payload.id };
}

export async function fetchWaitlist(
  supabase: SupabaseClient
): Promise<{ rows: WaitlistSignup[]; error?: string }> {
  const { data, error } = await supabase
    .from("waitlist_signups")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return { rows: [], error: error.message };
  }
  return { rows: (data || []) as WaitlistSignup[] };
}

export async function updateWaitlistStatus(
  supabase: SupabaseClient,
  id: string,
  status: WaitlistStatus,
  adminNotes?: string
): Promise<{ ok: boolean; error?: string }> {
  const payload: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (adminNotes !== undefined) payload.admin_notes = adminNotes;

  const { error } = await supabase
    .from("waitlist_signups")
    .update(payload)
    .eq("id", id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * When admin approves a recruiter waitlist row, activate multi-job on matching profile.
 */
export async function activateRecruiterByEmail(
  supabase: SupabaseClient,
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const { data, error } = await supabase.rpc("activate_recruiter_by_email", { p_email: email });

  if (error) return { ok: false, error: error.message };
  if (!data) {
    return {
      ok: false,
      error:
        "No account with that email yet — mark waitlist approved and invite them to sign up as recruiter.",
    };
  }
  return { ok: true };
}
