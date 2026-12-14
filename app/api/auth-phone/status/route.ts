import { NextResponse, type NextRequest } from "next/server";
import { PHONE_ATTEMPT_COOKIE, PHONE_COOKIE, phoneDemoEnabled, phoneVerificationStatus, phoneVerifyEnabled, readVerifiedPhone, signPhoneCookie } from "@/lib/auth-phone";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  const headers = { "Cache-Control": "no-store" };
  if (id === null) return NextResponse.json({ verified: Boolean(await readVerifiedPhone(req)) }, { headers });
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ verified: false }, { status: 400, headers });
  if (req.cookies.get(PHONE_ATTEMPT_COOKIE)?.value !== id) {
    return NextResponse.json({ verified: false, error: "Start a new WhatsApp check." }, { status: 403, headers });
  }
  if (!phoneVerifyEnabled() && !phoneDemoEnabled()) {
    return NextResponse.json({ verified: false }, { status: 503, headers });
  }
  const s = await phoneVerificationStatus(id);
  const c = s.verified && s.phone ? await signPhoneCookie(s.phone, s.name || "") : null;
  const res = NextResponse.json({ verified: Boolean(c) }, { headers });
  if (c) {
    res.cookies.set(PHONE_COOKIE, c.value, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: c.maxAge,
    });
  }
  return res;
}
