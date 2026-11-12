import { NextResponse } from "next/server";
import { demoVerify } from "@/lib/auth-phone";
import { DEMO_DATA } from "@/lib/demo";

/** Demo builds only: simulate the inbound WhatsApp message. */
export async function POST(req: Request) {
  if (!DEMO_DATA || process.env.ROLLR_WHATSAPP_NUMBER) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  return NextResponse.json({ ok: demoVerify(id || "") });
}
