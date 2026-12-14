import { NextResponse } from "next/server";
import { PHONE_ATTEMPT_COOKIE, phoneDemoEnabled, phoneVerifyEnabled, startPhoneVerification, normalizePhone } from "@/lib/auth-phone";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/server-supabase";
import { verifyTurnstile } from "@/lib/turnstile";

export async function POST(req: Request) {
  const body: { phone?: unknown; name?: unknown; turnstile?: unknown } | null = await req.json().catch(() => null);
  const digits = typeof body?.phone === "string" ? normalizePhone(body.phone) : "";
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  if (!/^\d{11,15}$/.test(digits) || !name) {
    return NextResponse.json({ ok: false, error: "Name and WhatsApp number needed." }, { status: 400 });
  }
  if (!phoneVerifyEnabled() && !phoneDemoEnabled()) {
    return NextResponse.json({ ok: false, error: "WhatsApp verify is off.", disabled: true }, { status: 503 });
  }
  const ip = clientIp(req);
  if (!(await limit(`pv:ip:${await hashRateKey(ip)}`, 6, 3600)) || !(await limit(`pv:ph:${await hashRateKey(digits)}`, 4, 3600))) {
    return NextResponse.json({ ok: false, error: "Too many tries. Wait a bit." }, { status: 429 });
  }
  const ts = await verifyTurnstile(typeof body?.turnstile === "string" ? body.turnstile : null, ip, "phone_verify");
  if (!ts.ok) return NextResponse.json({ ok: false, error: ts.error }, { status: 403 });
  try {
    const s = await startPhoneVerification(digits, name);
    const res = NextResponse.json({ ok: true, ...s }, { headers: { "Cache-Control": "no-store" } });
    res.cookies.set(PHONE_ATTEMPT_COOKIE, s.id, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
      path: "/api/auth-phone", expires: new Date(s.expiresAt),
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Could not start verification. Try again." }, { status: 503 });
  }
}
