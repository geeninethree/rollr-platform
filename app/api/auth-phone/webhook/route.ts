import { NextResponse } from "next/server";
import { confirmFromInbound } from "@/lib/auth-phone";

/**
 * WhatsApp Cloud API webhook (Meta). Free tier: user-initiated conversations.
 * GET  — subscription handshake with WHATSAPP_VERIFY_TOKEN.
 * POST — inbound messages; signature checked with WHATSAPP_APP_SECRET.
 * We never reply automatically; we only read "ROLLR <code>" texts.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (token && u.searchParams.get("hub.mode") === "subscribe" && u.searchParams.get("hub.verify_token") === token) {
    return new Response(u.searchParams.get("hub.challenge") || "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

async function validSignature(raw: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = Buffer.from(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw))).toString("hex");
  const given = header.slice(7);
  if (given.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

type WaPayload = {
  entry?: { changes?: { value?: { messages?: { from?: string; type?: string; text?: { body?: string } }[] } }[] }[];
};

export async function POST(req: Request) {
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("x-hub-signature-256")))) {
    return new Response("Bad signature", { status: 401 });
  }
  let body: WaPayload;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: true });
  }
  const entries = Array.isArray(body?.entry) ? body.entry : [];
  try {
    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const change of changes) {
        const messages = change?.value?.messages;
        if (!Array.isArray(messages)) continue;
        for (const message of messages) {
          if (message?.type === "text" && typeof message.from === "string" && typeof message.text?.body === "string") {
            await confirmFromInbound(message.from, message.text.body);
          }
        }
      }
    }
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
