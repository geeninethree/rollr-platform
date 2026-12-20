import {
  BRIEF_ID, briefActor, briefJson, creatorPhone, DEMO_CREATOR_PHONE, demoBriefs,
  ownedBriefs, publicBrief, whatsappNumber,
} from "@/lib/briefs-server";
import { maskContact } from "@/lib/brief-contact";
import { briefHasExpired, MESSAGE_MAX_LENGTH, type BriefMessage, type BriefSide, type BriefThread } from "@/lib/brief-thread";
import { hashRateKey, limit } from "@/lib/rate-limit";
import type { Inquiry } from "@/lib/types";

type Context = { params: Promise<{ id: string }> };

async function openBrief(req: Request, context: Context, side: BriefSide) {
  const { id } = await context.params;
  const missing = () => briefJson({ error: "Enquiry not found." }, 404);
  if (!BRIEF_ID.test(id)) return { error: missing() } as const;
  const actor = await briefActor(req, side);
  if (actor.error) return { error: actor.error } as const;
  const { svc } = actor;
  if (!svc) {
    const demo = demoBriefs.get(id);
    if (!demo || demo.brief.client_whatsapp !== actor.phone) return { error: missing() } as const;
    return { actor, brief: demo.brief, demo } as const;
  }
  if (side === "creator" && !actor.listingIds.length) return { error: missing() } as const;
  const { data, error } = await ownedBriefs({ ...actor, svc }, side).eq("id", id).maybeSingle();
  if (error) return { error: briefJson({ error: "Couldn’t open this enquiry. Try again." }, 503) } as const;
  if (!data) return { error: missing() } as const;
  return { actor, brief: data as Inquiry, demo: null } as const;
}

function requestedSide(req: Request) {
  return new URL(req.url).searchParams.get("as") === "creator" ? "creator" : "client";
}

export async function GET(req: Request, context: Context) {
  const side = requestedSide(req);
  const result = await openBrief(req, context, side);
  if (result.error) return result.error;
  const { actor, brief, demo } = result;
  const { svc } = actor;
  try {
    let messages = demo?.messages ?? [];
    if (svc) {
      const { data, error } = await svc.from("brief_messages")
        .select("id, sender, body, created_at")
        .eq("inquiry_id", brief.id)
        .order("created_at", { ascending: true }).order("id", { ascending: true });
      if (error) throw error;
      messages = data as BriefMessage[];
    }
    const thread: BriefThread = {
      brief: publicBrief(brief),
      messages: messages.map((item) => ({ ...item, body: maskContact(item.body) })),
    };
    if (brief.status === "accepted" && side === "creator") {
      const phone = whatsappNumber(brief.client_whatsapp);
      if (phone) thread.creatorWhatsAppUrl = "https://wa.me/" + phone;
    }
    if (brief.status === "accepted" && side === "client" && (demo || brief.client_verified)) {
      let creatorUserId: string | undefined;
      let creatorNumber: string | null = DEMO_CREATOR_PHONE;
      if (svc) {
        const { data, error } = await svc.from("creator_profiles").select("profile_id").eq("id", brief.creator_id).single();
        if (error) throw error;
        creatorUserId = data.profile_id;
        creatorNumber = actor.phone ? await creatorPhone(svc, data.profile_id) : null;
      }
      if (!creatorUserId || (creatorUserId !== actor.userId && creatorUserId !== brief.client_user_id)) {
        if (!actor.phone) thread.review = "verify";
        else if (actor.phone === brief.client_whatsapp && actor.phone !== creatorNumber &&
                 (!brief.client_user_id || brief.client_user_id === actor.userId)) {
          let reviewed = Boolean(demo?.reviewed);
          if (svc && brief.client_confirmed_at) {
            const { data, error } = await svc.from("reviews").select("id").eq("inquiry_id", brief.id)
              .not("client_confirmed_at", "is", null).maybeSingle();
            if (error) throw error;
            reviewed = Boolean(data);
          }
          thread.review = reviewed ? "submitted" : brief.client_confirmed_at ? "write" : "confirm";
        }
      }
    }
    return briefJson(thread);
  } catch {
    return briefJson({ error: "Couldn’t load this thread. Try again." }, 503);
  }
}

export async function POST(req: Request, context: Context) {
  const side = requestedSide(req);
  const result = await openBrief(req, context, side);
  if (result.error) return result.error;
  const { actor, brief, demo } = result;
  const input: { body?: unknown } | null = await req.json().catch(() => null);
  const raw = typeof input?.body === "string" ? input.body.trim() : "";
  const body = maskContact(raw).trim();
  if (!body || raw.length > MESSAGE_MAX_LENGTH || body.length > MESSAGE_MAX_LENGTH) {
    return briefJson({ error: `Write a message up to ${MESSAGE_MAX_LENGTH} characters.` }, 400);
  }
  if (brief.status !== "pending" || briefHasExpired(brief.created_at, brief.event_date)) {
    return briefJson({ error: "This thread is closed." }, 409);
  }
  const identity = side === "client" ? actor.phone ?? actor.userId : actor.userId ?? actor.phone;
  if (!(await limit(`brief-message:${brief.id}:${side}`, 20, 3600)) ||
      !(await limit(`brief-message:${side}:${await hashRateKey(identity ?? "")}`, 60, 3600))) {
    return briefJson({ error: "Too many messages. Try again in a while." }, 429);
  }
  if (demo) {
    if (demo.brief.status !== "pending") return briefJson({ error: "This thread is closed." }, 409);
    demo.messages.push({ id: crypto.randomUUID(), sender: side, body, created_at: new Date().toISOString() });
  } else if (actor.svc) {
    const { data, error } = await actor.svc.rpc("post_pending_brief_message", {
      p_id: brief.id, p_sender: side, p_body: body,
    });
    if (error) return briefJson({ error: "Couldn’t send your message. Try again." }, 503);
    if (!data) return briefJson({ error: "This thread is closed." }, 409);
  }
  return briefJson({ ok: true }, 201);
}

export async function PATCH(req: Request, context: Context) {
  const result = await openBrief(req, context, "creator");
  if (result.error) return result.error;
  const { actor: { svc, userId, listingIds }, brief, demo } = result;
  const input: { status?: unknown; phone?: unknown } | null = await req.json().catch(() => null);
  const status = input?.status;
  if (status !== "accepted" && status !== "declined") return briefJson({ error: "Choose Accept or Decline." }, 400);
  if (brief.status === "expired" || (brief.status === "pending" && briefHasExpired(brief.created_at, brief.event_date))) {
    return briefJson({ error: "This enquiry has expired." }, 409);
  }
  if (brief.status !== "pending") {
    return brief.status === status ? briefJson({ ok: true }) : briefJson({ error: "This enquiry already has a reply." }, 409);
  }
  const updated_at = new Date().toISOString();
  if (demo) {
    demo.brief = { ...brief, status, updated_at };
    return briefJson({ ok: true });
  }
  if (!svc || !userId) return briefJson({ error: "Sign in to update this enquiry." }, 401);
  try {
    if (status === "accepted" && !await creatorPhone(svc, userId)) {
      const phone = typeof input?.phone === "string" ? whatsappNumber(input.phone) : null;
      if (!phone) return briefJson({ error: "Add your WhatsApp number to accept this enquiry." }, 400);
      const { data: retired, error: lookupError } = await svc.from("creator_onboarding").select("profile_id")
        .eq("profile_id", userId).eq("phone", phone).not("retired_at", "is", null).maybeSingle();
      if (lookupError) throw lookupError;
      if (retired) return briefJson({ error: "Use a different WhatsApp number for this listing." }, 409);
      const { error } = await svc.from("profiles").update({ phone }).eq("id", userId).select("id").single();
      if (error?.code === "23505") return briefJson({ error: "That number is used on another account." }, 409);
      if (error) throw error;
    }
    const { data, error } = await svc.from("inquiries").update({ status, updated_at })
      .eq("id", brief.id).in("creator_id", listingIds).eq("status", "pending").select("id").maybeSingle();
    if (error?.message.includes("BRIEF_EXPIRED")) return briefJson({ error: "This enquiry has expired." }, 409);
    if (error) throw error;
    return data ? briefJson({ ok: true }) : briefJson({ error: "This enquiry already has a reply." }, 409);
  } catch {
    return briefJson({ error: "Couldn’t update this enquiry. Try again." }, 503);
  }
}

export async function PUT(req: Request, context: Context) {
  const result = await openBrief(req, context, "client");
  if (result.error) return result.error;
  const { actor, brief, demo } = result;
  if (!actor.phone) return briefJson({ error: "Verify the WhatsApp number you used for this enquiry." }, 401);
  const input = await req.json().catch(() => null);
  const action = input?.action;
  if (action !== "confirm_booking" && action !== "review") return briefJson({ error: "Choose a booking or review action." }, 400);
  const rating = input?.rating;
  const body = typeof input?.body === "string" ? input.body.trim() : "";
  if (action === "review" && (!Number.isInteger(rating) || rating < 1 || rating > 5 || body.length > 2000)) {
    return briefJson({ error: "Choose 1 to 5 stars and keep your review under 2,000 characters." }, 400);
  }

  let outcome: string;
  if (demo) {
    if (brief.status !== "accepted" || actor.phone === DEMO_CREATOR_PHONE) outcome = "not_allowed";
    else if (action === "confirm_booking") {
      demo.brief.client_confirmed_at ??= new Date().toISOString();
      outcome = "ok";
    } else if (!brief.client_confirmed_at) outcome = "confirm_first";
    else if (demo.reviewed) outcome = "already_reviewed";
    else {
      demo.reviewed = true;
      outcome = "ok";
    }
  } else if (actor.svc) {
    const { data, error } = await actor.svc.rpc("update_client_brief_review", {
      p_id: brief.id, p_phone: actor.phone, p_user_id: actor.userId, p_action: action,
      p_rating: action === "review" ? rating : null, p_body: maskContact(body).slice(0, 2000),
    });
    if (error) return briefJson({ error: "Couldn’t save your response. Try again." }, 503);
    outcome = data;
  } else {
    return briefJson({ error: "Reviews are unavailable." }, 503);
  }

  if (outcome === "ok") return briefJson({ ok: true });
  if (outcome === "not_allowed") return briefJson({ error: "Only the original verified client can review this booking." }, 403);
  if (outcome === "already_reviewed") return briefJson({ error: "You’ve already reviewed this booking." }, 409);
  return briefJson({ error: "Confirm the booking happened before leaving a review." }, 409);
}
