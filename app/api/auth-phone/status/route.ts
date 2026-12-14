import { NextResponse } from "next/server";
import { PHONE_COOKIE, phoneDemoEnabled, phoneVerificationStatus, phoneVerifyEnabled, signPhoneCookie } from "@/lib/auth-phone";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ verified: false }, { status: 400 });
  const headers = { "Cache-Control": "no-store" };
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
