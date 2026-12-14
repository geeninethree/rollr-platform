import { NextResponse } from "next/server";
import { demoVerify, phoneDemoEnabled } from "@/lib/auth-phone";

/** Demo builds only: simulate the inbound WhatsApp message. */
export async function POST(req: Request) {
  if (!phoneDemoEnabled()) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const body: { id?: unknown } | null = await req.json().catch(() => null);
  return NextResponse.json({ ok: typeof body?.id === "string" && demoVerify(body.id) });
}
