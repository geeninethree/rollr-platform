import { NextResponse } from "next/server";
import { DEMO_DATA } from "@/lib/demo";
import { notifyNewBrief } from "@/lib/notify";
import { hashIp, limit } from "@/lib/rate-limit";
import { clientIp, getRouteSupabase, getServiceSupabase } from "@/lib/server-supabase";
import { verifyTurnstile } from "@/lib/turnstile";
import { readVerifiedPhone } from "@/lib/auth-phone";
import type { SendBriefInput } from "@/lib/types";

const BRIEF_TYPES = new Set(["shoot", "edit", "full_package"]);
const BANDS = new Set(["u10k", "u25k", "u50k", "u1l", "1lplus"]);

/**
 * The only way to create a brief (00023 removed anon insert):
 * Turnstile → DB rate limits → service insert (DB triggers re-check budget,
 * busy date, creator published, per-contact limits) → one notification.
 */
export async function POST(req: Request) {
  const ip = clientIp(req);
  let body: SendBriefInput & { budget_band?: string; turnstile?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  const digits = String(body.client_whatsapp || "").replace(/\D/g, "");
  if (!body.creator_id || !body.client_name?.trim() || digits.length < 10 || !body.message?.trim()) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }
  if (!BRIEF_TYPES.has(body.brief_type)) {
    return NextResponse.json({ ok: false, error: "Bad brief type" }, { status: 400 });
  }

  const ipKey = await hashIp(ip);
  if (!(await limit(`brief:ip:${ipKey}`, 10, 3600)) || !(await limit(`brief:wa:${digits}`, 8, 86400))) {
    return NextResponse.json(
      { ok: false, error: "Too many briefs from here. Try again in a while." },
      { status: 429 }
    );
  }

  const ts = await verifyTurnstile(body.turnstile, ip);
  if (!ts.ok) return NextResponse.json({ ok: false, error: ts.error }, { status: 403 });

  const svc = getServiceSupabase();
  if (!svc) {
    if (DEMO_DATA) {
      // Demo build: pretend success so the flow can be shown end to end.
      return NextResponse.json({ ok: true, id: `demo-${Date.now().toString(36)}`, thread_token: "demo" });
    }
    return NextResponse.json({ ok: false, error: "Briefs are not configured yet." }, { status: 503 });
  }

  const route = getRouteSupabase();
  const userId = route ? (await route.auth.getUser()).data.user?.id ?? null : null;
  const verified = await readVerifiedPhone(req);

  const { data, error } = await svc
    .from("inquiries")
    .insert({
      creator_id: body.creator_id,
      creator_name: String(body.creator_name || "").slice(0, 120),
      client_name: body.client_name.trim().slice(0, 120),
      client_whatsapp: String(body.client_whatsapp).trim().slice(0, 40),
      client_email: body.client_email?.trim().slice(0, 200) || null,
      client_user_id: userId,
      client_verified: Boolean(verified && verified.phone === digits),
      brief_type: body.brief_type,
      event_date: String(body.event_date || "").slice(0, 20),
      location: String(body.location || "").slice(0, 120),
      category: String(body.category || "").slice(0, 80),
      budget: body.budget?.trim().slice(0, 80) || null,
      budget_band: body.budget_band && BANDS.has(body.budget_band) ? body.budget_band : null,
      message: body.message.trim().slice(0, 4000),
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
      ["BUDGET_BELOW_STARTS_FROM", "This budget is below their starting price.", 409],
      ["CREATOR_BUSY_ON_DATE", "They’re booked on that date. Pick another date.", 409],
    ];
    const hit = map.find(([k]) => m.includes(k));
    if (!hit) console.warn("[api/briefs] insert", m);
    return NextResponse.json(
      { ok: false, error: hit ? hit[1] : "Couldn’t send your brief. Try again." },
      { status: hit ? hit[2] : 500 }
    );
  }

  void notifyNewBrief(svc, data.id).catch(() => undefined);
  return NextResponse.json({ ok: true, id: data.id, thread_token: data.thread_token });
}
