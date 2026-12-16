import { NextResponse } from "next/server";
import { phoneDemoEnabled, readVerifiedPhone } from "@/lib/auth-phone";
import { onboardingHandle, readOnboardingDraft } from "@/lib/onboarding";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp, getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import type { ProcessKind } from "./process";

export function uploadError(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export function isUploadKind(value: unknown): value is ProcessKind {
  return value === "avatar" || value === "cover" || value === "work";
}

export async function uploadActor(req: Request, allowDemo = false) {
  const onboarding = req.headers.get("x-rollr-upload") === "onboarding";
  const verified = onboarding ? await readVerifiedPhone(req) : null;
  if (onboarding && !verified) return { error: uploadError("Verify your WhatsApp number.", 401) };

  const route = await getRouteSupabase();
  const user = route ? (await route.auth.getUser()).data.user : null;
  const demo = Boolean(verified && phoneDemoEnabled());
  if (!user && !(allowDemo && demo)) {
    return { error: uploadError(demo ? "Choose a photo under 3 MB in the demo." : "Please sign in first.", 401) };
  }
  return { user, verified, demo };
}

export async function allowUpload(req: Request, userKey: string, action: "upload" | "finish" = "upload") {
  const ipKey = await hashRateKey(clientIp(req));
  const max = action === "upload" ? 60 : 120;
  return await limit(`${action}:u:${userKey}`, max, 3600) &&
    await limit(`${action}:ip:${ipKey}`, 2 * max, 3600);
}

/** Both routes use the saved handle. The verified phone must own the signup draft. */
export async function uploadHandle(userId: string, phone?: string) {
  const svc = getServiceSupabase();
  if (!svc) return { error: uploadError("Uploads aren’t set up yet.", 503) };

  if (phone) {
    const { data, error } = await svc.from("creator_onboarding").select("profile_id, draft")
      .eq("phone", phone).is("retired_at", null).maybeSingle();
    if (error) throw error;
    if (data?.profile_id !== userId) return { error: uploadError("Verify your WhatsApp number again.", 401) };
    return { handle: data.draft ? onboardingHandle(readOnboardingDraft(data.draft)) : null };
  }

  const { data, error } = await svc.from("creator_profiles").select("instagram_handle, handle")
    .eq("profile_id", userId).maybeSingle();
  if (error) throw error;
  return { handle: data?.instagram_handle || data?.handle || null };
}
