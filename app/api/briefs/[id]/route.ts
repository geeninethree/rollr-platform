import {
  BRIEF_ID, briefActor, briefJson, creatorPhone, DEMO_CREATOR_PHONE, demoBriefs,
  maskContact, ownedBriefs, publicBrief, whatsappNumber,
} from "@/lib/briefs-server";
import { MESSAGE_MAX_LENGTH, type BriefMessage, type BriefSide, type BriefThread } from "@/lib/brief-thread";
import { hashRateKey, limit } from "@/lib/rate-limit";
import type { Inquiry } from "@/lib/types";

type Context = { params: Promise<{ id: string }> };

async function openBrief(req: Request, context: Context, side: BriefSide) {
  const { id } = await context.params;
  const missing = () => briefJson({ error: "Brief not found." }, 404);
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
  if (error) return { error: briefJson({ error: "Couldn’t open this brief. Try again." }, 503) } as const;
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
  const { actor: { svc }, brief, demo } = result;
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
      messages: brief.status === "accepted" ? messages : messages.map((item) => ({ ...item, body: maskContact(item.body) })),
    };
    if (brief.status === "accepted") {
      let phone = side === "creator" ? whatsappNumber(brief.client_whatsapp) : DEMO_CREATOR_PHONE;
      if (side === "client" && svc) {
        const { data, error } = await svc.from("creator_profiles").select("profile_id").eq("id", brief.creator_id).single();
        if (error) throw error;
        phone = await creatorPhone(svc, data.profile_id);
      }
      if (phone) thread.whatsappUrl = `https://wa.me/${phone}`;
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
  if (brief.status !== "pending") return briefJson({ error: "This thread is closed." }, 409);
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
  if (brief.status !== "pending") {
    return brief.status === status ? briefJson({ ok: true }) : briefJson({ error: "This brief already has a reply." }, 409);
  }
  const updated_at = new Date().toISOString();
  if (demo) {
    demo.brief = { ...brief, status, updated_at };
    return briefJson({ ok: true });
  }
  if (!svc || !userId) return briefJson({ error: "Sign in to update this brief." }, 401);
  try {
    if (status === "accepted" && !await creatorPhone(svc, userId)) {
      const phone = typeof input?.phone === "string" ? whatsappNumber(input.phone) : null;
      if (!phone) return briefJson({ error: "Add your WhatsApp number to accept this brief." }, 400);
      const { error } = await svc.from("profiles").update({ phone }).eq("id", userId).select("id").single();
      if (error?.code === "23505") return briefJson({ error: "That number is used on another account." }, 409);
      if (error) throw error;
    }
    const { data, error } = await svc.from("inquiries").update({ status, updated_at })
      .eq("id", brief.id).in("creator_id", listingIds).eq("status", "pending").select("id").maybeSingle();
    if (error) throw error;
    return data ? briefJson({ ok: true }) : briefJson({ error: "This brief already has a reply." }, 409);
  } catch {
    return briefJson({ error: "Couldn’t update this brief. Try again." }, 503);
  }
}
