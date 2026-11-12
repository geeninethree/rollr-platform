import { NextResponse } from "next/server";
import { PHONE_COOKIE, phoneVerificationStatus, signPhoneCookie } from "@/lib/auth-phone";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ verified: false }, { status: 400 });
  const s = await phoneVerificationStatus(id);
  const res = NextResponse.json({ verified: s.verified });
  if (s.verified && s.phone) {
    const c = await signPhoneCookie(s.phone, s.name || "");
    res.cookies.set(PHONE_COOKIE, c.value, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: c.maxAge,
    });
  }
  return res;
}
