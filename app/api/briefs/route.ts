import { NextResponse } from "next/server";
import { DEMO_DATA } from "@/lib/demo";
import { normalizePhone, readVerifiedPhone } from "@/lib/auth-phone";
import { bandById } from "@/lib/budget";
import { notifyNewBrief } from "@/lib/notify";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp, getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import { verifyTurnstile } from "@/lib/turnstile";

const BRIEF_TYPES = new Set(["shoot", "edit", "full_package"]);
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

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
  const name = field("client_name");
  const digits = normalizePhone(field("client_whatsapp"));
  const message = field("message");
  const type = field("brief_type");
  const date = field("event_date");
  const bandId = field("budget_band");
  const band = bandById(bandId);
  const svc = getServiceSupabase();
  const demo = DEMO_DATA && !svc;
  if (!creatorId || (!demo && !UUID.test(creatorId)) || !name || !/^\d{11,15}$/.test(digits) || !message || message.length > 4000) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }
  if (body?.consent !== true) {
    return NextResponse.json({ ok: false, error: "Please agree to share your brief and contact details." }, { status: 400 });
  }
  if (!BRIEF_TYPES.has(type)) {
    return NextResponse.json({ ok: false, error: "Bad brief type" }, { status: 400 });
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
  if (!(await limit(`brief:ip:${ipKey}`, 10, 3600)) || !(await limit(`brief:wa:${await hashRateKey(digits)}`, 8, 86400))) {
    return NextResponse.json(
      { ok: false, error: "Too many briefs from here. Try again in a while." },
      { status: 429 }
    );
  }

  const ts = await verifyTurnstile(field("turnstile"), ip, "brief");
  if (!ts.ok) return NextResponse.json({ ok: false, error: ts.error }, { status: 403 });

  if (!svc) {
    if (demo) {
      // Demo build: pretend success so the flow can be shown end to end.
      return NextResponse.json({ ok: true, id: `demo-${Date.now().toString(36)}` });
    }
    return NextResponse.json({ ok: false, error: "Briefs are not configured yet." }, { status: 503 });
  }

  const route = await getRouteSupabase();
  const userId = route ? (await route.auth.getUser()).data.user?.id ?? null : null;
  const verified = await readVerifiedPhone(req);

  const { data, error } = await svc
    .from("inquiries")
    .insert({
      creator_id: creatorId,
      creator_name: "Creator", // Filled from the listing by the insert trigger.
      client_name: name.slice(0, 120),
      client_whatsapp: digits,
      client_email: field("client_email").slice(0, 200) || null,
      client_user_id: userId,
      client_verified: Boolean(verified && verified.phone === digits),
      brief_type: type,
      event_date: date,
      location: field("location").slice(0, 120),
      category: field("category").slice(0, 80),
      budget: band?.label ?? (field("budget").slice(0, 80) || null),
      budget_band: band?.id ?? null,
      message,
      status: "pending",
      source_ip_hash: ipKey,
    })
    .select("id, thread_token")
    .single();

  if (error) {
    const m = error.message || "";
    const map: [string, string, number][] = [
      ["RATE_LIMIT", "Too many briefs from this contact. Try again later.", 429],
      ["CREATOR_NOT_PUBLIC", "This creator is not live on the directory yet.", 409],
      ["CREATOR_NOT_FOUND", "This creator is not live on the directory yet.", 409],
      ["BUDGET_BELOW_STARTS_FROM", "This budget is below their starting price.", 409],
      ["CREATOR_BUSY_ON_DATE", "They’re booked on that date. Pick another date.", 409],
    ];
    const hit = map.find(([k]) => m.includes(k));
    if (!hit) console.warn("[api/briefs] insert", error.code);
    return NextResponse.json(
      { ok: false, error: hit ? hit[1] : "Couldn’t send your brief. Try again." },
      { status: hit ? hit[2] : 500 }
    );
  }

  // Finish the send before returning. A saved brief remains available in Inbox
  // even if the optional email provider is unavailable.
  await notifyNewBrief(svc, data.id).catch(() => console.warn("[api/briefs] notification failed"));
  return NextResponse.json({ ok: true, id: data.id, thread_token: data.thread_token });
}
