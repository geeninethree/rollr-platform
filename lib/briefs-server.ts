import { NextResponse } from "next/server";
import { normalizePhone, readVerifiedPhone } from "@/lib/auth-phone";
import { maskContact } from "@/lib/brief-contact";
import { DEMO_DATA } from "@/lib/demo";
import { getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import { briefHasExpired, type BriefMessage, type BriefSide, type BriefSummary } from "@/lib/brief-thread";
import type { Inquiry } from "@/lib/types";

export const INQUIRY_FIELDS = "id, creator_id, creator_name, client_name, client_whatsapp, client_email, brief_type, event_date, location, category, budget, message, status, created_at, updated_at, client_verified, client_user_id, client_confirmed_at";
export const BRIEF_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type DemoBrief = { brief: Inquiry; messages: BriefMessage[]; reviewed?: boolean };
const demoGlobal = globalThis as typeof globalThis & { rollrDemoBriefs?: Map<string, DemoBrief> };
export const demoBriefs = (demoGlobal.rollrDemoBriefs ??= new Map<string, DemoBrief>());
export const DEMO_CREATOR_PHONE = "919000000000";

export function briefJson(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

export function whatsappNumber(raw: string | null | undefined) {
  const phone = normalizePhone(raw ?? "");
  return /^\d{11,15}$/.test(phone) ? phone : null;
}

export function publicBrief(row: Inquiry): BriefSummary {
  const safe = (text: string) => row.status === "accepted" ? text : maskContact(text);
  return {
    id: row.id, creator_id: row.creator_id, creator_name: maskContact(row.creator_name),
    client_name: safe(row.client_name), brief_type: row.brief_type,
    event_date: row.event_date ?? "", location: safe(row.location ?? ""),
    category: safe(row.category ?? ""), budget: row.budget ? safe(row.budget) : undefined,
    message: safe(row.message), status: row.status === "pending" && briefHasExpired(row.created_at, row.event_date) ? "expired" : row.status,
    created_at: row.created_at, updated_at: row.updated_at,
  };
}

export async function briefActor(req: Request, side: BriefSide) {
  const svc = getServiceSupabase();
  const verified = side === "client" || !svc ? await readVerifiedPhone(req) : null;
  if (!svc) {
    if (!DEMO_DATA) return { error: briefJson({ error: "Enquiries are unavailable." }, 503) } as const;
    if (!verified) return { error: briefJson({ error: "Verify your WhatsApp to continue." }, 401) } as const;
    return { svc: null, phone: verified.phone, listingIds: [] as string[], userId: null } as const;
  }
  const session = await getRouteSupabase();
  const userId = session ? (await session.auth.getUser()).data.user?.id ?? null : null;
  if (side === "client") {
    if (!verified && !userId) return { error: briefJson({ error: "Verify your WhatsApp to continue." }, 401) } as const;
    return { svc, phone: verified?.phone ?? null, listingIds: [] as string[], userId } as const;
  }
  if (!userId) return { error: briefJson({ error: "Sign in to view your inbox." }, 401) } as const;
  const { data, error } = await svc.from("creator_profiles").select("id").eq("profile_id", userId);
  if (error) return { error: briefJson({ error: "Couldn’t load your inbox." }, 503) } as const;
  return { svc, phone: null, listingIds: (data ?? []).map((item) => String(item.id)), userId } as const;
}

export type BriefActor = Exclude<Awaited<ReturnType<typeof briefActor>>, { error: NextResponse }>;

export function ownedBriefs(actor: BriefActor & { svc: NonNullable<BriefActor["svc"]> }, side: BriefSide) {
  const query = actor.svc.from("inquiries").select(`${INQUIRY_FIELDS}, creator_profiles!inner(is_sample)`)
    .eq("creator_profiles.is_sample", false);
  if (side === "creator") return query.in("creator_id", actor.listingIds);
  if (actor.phone && actor.userId) {
    return query.or(`client_user_id.eq.${actor.userId},and(client_whatsapp.eq.${actor.phone},client_verified.eq.true)`);
  }
  if (actor.phone) return query.eq("client_whatsapp", actor.phone).eq("client_verified", true);
  return query.eq("client_user_id", actor.userId);
}

export async function creatorPhone(svc: NonNullable<BriefActor["svc"]>, userId: string) {
  const signup = await svc.from("creator_onboarding").select("phone, retired_at").eq("profile_id", userId).maybeSingle();
  if (signup.error) throw new Error("Couldn’t load the WhatsApp number.");
  if (signup.data && !signup.data.retired_at) return whatsappNumber(signup.data.phone);
  const { data, error } = await svc.from("profiles").select("phone").eq("id", userId).maybeSingle();
  if (error) throw new Error("Couldn’t load the WhatsApp number.");
  const phone = whatsappNumber(data?.phone);
  return phone === signup.data?.phone ? null : phone;
}
