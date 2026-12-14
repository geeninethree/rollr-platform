import { NextResponse, type NextRequest } from "next/server";
import { PHONE_ATTEMPT_COOKIE, demoVerify, phoneDemoEnabled } from "@/lib/auth-phone";

/** Demo builds only: simulate the inbound WhatsApp message. */
export async function POST(req: NextRequest) {
  if (!phoneDemoEnabled()) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const body: { id?: unknown } | null = await req.json().catch(() => null);
  if (typeof body?.id !== "string" || req.cookies.get(PHONE_ATTEMPT_COOKIE)?.value !== body.id) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  return NextResponse.json({ ok: demoVerify(body.id) });
}
