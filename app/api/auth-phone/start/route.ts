import { NextResponse } from "next/server";
import { phoneVerifyEnabled, startPhoneVerification, normalizePhone } from "@/lib/auth-phone";
import { DEMO_DATA } from "@/lib/demo";
import { hashIp, limit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/server-supabase";
import { verifyTurnstile } from "@/lib/turnstile";

export async function POST(req: Request) {
  const { phone, name, turnstile } = (await req.json().catch(() => ({}))) as {
    phone?: string; name?: string; turnstile?: string;
  };
  const digits = normalizePhone(phone || "");
  if (digits.length < 11 || !name?.trim()) {
    return NextResponse.json({ ok: false, error: "Name and WhatsApp number needed." }, { status: 400 });
  }
  if (!phoneVerifyEnabled() && !DEMO_DATA) {
    return NextResponse.json({ ok: false, error: "WhatsApp verify is off.", disabled: true }, { status: 503 });
  }
  const ip = clientIp(req);
  if (!(await limit(`pv:ip:${await hashIp(ip)}`, 6, 3600)) || !(await limit(`pv:ph:${digits}`, 4, 3600))) {
    return NextResponse.json({ ok: false, error: "Too many tries. Wait a bit." }, { status: 429 });
  }
  const ts = await verifyTurnstile(turnstile, ip);
  if (!ts.ok) return NextResponse.json({ ok: false, error: ts.error }, { status: 403 });
  const s = await startPhoneVerification(digits, name.trim());
  // The code is not secret from the user (they send it); it's bound to their number.
  return NextResponse.json({ ok: true, ...s });
}
