import { NextResponse } from "next/server";
import { DEMO_DATA } from "@/lib/demo";
import { readVerifiedPhone } from "@/lib/auth-phone";
import { bandById, fitsBudget } from "@/lib/budget";
import { isBusy } from "@/lib/busy-dates";
import { maskContact } from "@/lib/brief-contact";
import { briefHasExpired, CREATOR_BRIEFS_PER_HOUR } from "@/lib/brief-thread";
import { BRIEF_ID, briefActor, briefJson, creatorPhone, demoBriefs, ownedBriefs, publicBrief } from "@/lib/briefs-server";
import { displayPriceForMode } from "@/lib/format";
import { getCreatorById } from "@/lib/mock-data";
import { creatorIsDiscoverable, NOT_TAKING_BOOKINGS } from "@/lib/plans";
import { notifyNewBrief } from "@/lib/notify";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp, getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import { verifyTurnstile } from "@/lib/turnstile";
import type { BriefType, Inquiry } from "@/lib/types";

const BRIEF_TYPES = new Set(["shoot", "edit", "full_package"]);

export async function GET(req: Request) {
  const side = new URL(req.url).searchParams.get("as") === "creator" ? "creator" : "client";
  const actor = await briefActor(req, side);
  if (actor.error) return actor.error;
  if (!actor.svc) {
    const briefs = Array.from(demoBriefs.values(), ({ brief }) => brief)
      .filter((brief) => brief.client_whatsapp === actor.phone).reverse().map(publicBrief);
    return briefJson({ briefs, demo: true, hasCreatorPhone: true, listingIds: [] });
  }
  if (side === "creator" && !actor.listingIds.length) {
    return briefJson({ briefs: [], listingIds: [] });
  }
  const { svc } = actor;
  try {
    const [{ data, error }, phone] = await Promise.all([
      ownedBriefs({ ...actor, svc }, side).order("created_at", { ascending: false }),
      side === "creator" && actor.userId ? creatorPhone(svc, actor.userId) : null,
    ]);
    if (error) throw error;
    return briefJson({
      briefs: (data as Inquiry[]).map((row) => ({
        ...publicBrief(row),
        // The creator's existing quote, invoice and booking tools use these fields.
        ...(side === "creator" && row.status === "accepted"
          ? { client_whatsapp: row.client_whatsapp, client_email: row.client_email }
          : {}),
      })),
      listingIds: actor.listingIds,
      hasCreatorPhone: Boolean(phone),
    });
  } catch {
    return briefJson({ error: "Couldn’t load your enquiries. Try again." }, 503);
  }
}

/**
 * The only way to create a brief (00023 removed anon insert):
 * Turnstile → DB rate limits → service insert (DB triggers re-check budget,
 * busy date, creator published, per-contact limits) → one notification.
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  const body: Record<string, unknown> | null = await req.json().catch(() => null);
  const field = (key: string) => typeof body?.[key] === "string" ? body[key].trim() : "";
  const creatorId = field("creator_id");
  const verified = await readVerifiedPhone(req);
  if (!verified) {
    return briefJson({ ok: false, error: "Verify your WhatsApp number to send this enquiry." }, 401);
  }
  const { name, phone: digits } = verified;
  const message = maskContact(field("message"));
  const type = field("brief_type");
  const date = field("event_date");
  const bandId = field("budget_band");
  const band = bandById(bandId);
  const svc = getServiceSupabase();
  const demo = DEMO_DATA && !svc;
  if (!svc && !demo) return briefJson({ ok: false, error: "Enquiries are unavailable." }, 503);
  if (!creatorId || (!demo && !BRIEF_ID.test(creatorId)) || !field("message") || field("message").length > 4000 || message.length > 4000) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }
  if (body?.consent !== true) {
    return NextResponse.json({ ok: false, error: "Please agree to share your event details and WhatsApp number." }, { status: 400 });
  }
  if (!BRIEF_TYPES.has(type)) {
    return NextResponse.json({ ok: false, error: "Choose a valid event or job type." }, { status: 400 });
  }
  if (date) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      return NextResponse.json({ ok: false, error: "Choose a valid date." }, { status: 400 });
    }
  }
  if (bandId && !band) {
    return NextResponse.json({ ok: false, error: "Choose a budget from the list." }, { status: 400 });
  }

  const ipKey = await hashRateKey(ip);
  if (!(await limit(`brief:ip:${ipKey}`, 10, 3600)) || !(await limit(`brief:wa:${await hashRateKey(digits)}`, 8, 86400)) ||
      (demo && !(await limit(`brief:creator:${creatorId}`, CREATOR_BRIEFS_PER_HOUR, 3600)))) {
    return NextResponse.json(
      { ok: false, error: "Too many enquiries from here. Try again in a while." },
      { status: 429 }
    );
  }

  const ts = await verifyTurnstile(field("turnstile"), ip, "brief");
  if (!ts.ok) return NextResponse.json({ ok: false, error: ts.error }, { status: 403 });

  const fields = {
      creator_id: creatorId,
      creator_name: "Creator", // Filled from the listing by the insert trigger.
      client_name: maskContact(name),
      client_whatsapp: digits,
      brief_type: type as BriefType,
      event_date: date,
      location: maskContact(field("location").slice(0, 120)),
      category: maskContact(field("category").slice(0, 80)),
      budget: band?.label ?? (maskContact(field("budget").slice(0, 80)) || undefined),
      message,
      status: "pending" as const,
  };
  if (briefHasExpired(new Date().toISOString(), date)) {
    return briefJson({ ok: false, error: "Choose a date that has not passed." }, 409);
  }
  if (!svc) {
    const creator = getCreatorById(creatorId);
    if (!creator || creator.listing_status !== "published") {
      return briefJson({ ok: false, error: "This profile isn’t taking enquiries yet." }, 409);
    }
    if (!creatorIsDiscoverable(creator)) {
      return briefJson({ ok: false, error: NOT_TAKING_BOOKINGS }, 409);
    }
    if (date && isBusy(creator.busy_dates, date)) return briefJson({ ok: false, error: "They’re booked on that date. Pick another date." }, 409);
    if (band && !fitsBudget(displayPriceForMode(creator, fields.brief_type === "full_package" ? "both" : fields.brief_type,
      fields.category ? [fields.category] : undefined), band)) {
      return briefJson({ ok: false, error: "This budget is below their starting price." }, 409);
    }
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    demoBriefs.set(id, { brief: { ...fields, id, creator_name: creator.full_name, created_at: now, updated_at: now }, messages: [] });
    return briefJson({ ok: true, id });
  }

  const route = await getRouteSupabase();
  const userId = route ? (await route.auth.getUser()).data.user?.id ?? null : null;
  const { data, error } = await svc
    .from("inquiries")
    .insert({
      ...fields,
      client_user_id: userId,
      client_verified: true,
      budget_band: band?.id ?? null,
      source_ip_hash: ipKey,
    })
    .select("id")
    .single();

  if (error) {
    const m = error.message || "";
    const map: [string, string, number][] = [
      ["CREATOR_FLOOD_LIMIT", "This profile has received too many enquiries. Try again later.", 429],
      ["RATE_LIMIT", "Too many enquiries from this contact. Try again later.", 429],
      ["BRIEF_EXPIRED", "Choose a date that has not passed.", 409],
      ["CREATOR_NOT_TAKING_BOOKINGS", NOT_TAKING_BOOKINGS, 409],
      ["CREATOR_NOT_PUBLIC", "This profile isn’t taking enquiries yet.", 409],
      ["CREATOR_NOT_FOUND", "This profile isn’t taking enquiries yet.", 409],
      ["BUDGET_BELOW_STARTS_FROM", "This budget is below their starting price.", 409],
      ["CREATOR_BUSY_ON_DATE", "They’re booked on that date. Pick another date.", 409],
    ];
    const hit = map.find(([k]) => m.includes(k));
    if (!hit) console.warn("[api/briefs] insert", error.code);
    return NextResponse.json(
      { ok: false, error: hit ? hit[1] : "Couldn’t send your enquiry. Try again." },
      { status: hit ? hit[2] : 500 }
    );
  }

  // Finish the send before returning. A saved brief remains available in Inbox
  // even if the optional email provider is unavailable.
  await notifyNewBrief(svc, data.id).catch(() => console.warn("[api/briefs] notification failed"));
  return briefJson({ ok: true, id: data.id });
}
