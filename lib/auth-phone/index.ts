/**
 * lib/auth-phone — client identity with just name + WhatsApp.
 *
 * Default provider "whatsapp_click" (free, no OTP SMS):
 *   1. start(): store a 6-digit code, return a wa.me link to ROLLR's WhatsApp
 *      Business number prefilled with "ROLLR 482911".
 *   2. The client taps Send in WhatsApp. Meta calls /api/auth-phone/webhook;
 *      we match sender number + code and mark verified.
 *   3. status() sees verified → we set a signed httpOnly cookie (30 days).
 * Fallbacks: email magic link or Google (existing Supabase auth at /login).
 * Live verification requires WhatsApp, a signing key and the shared database.
 * The in-memory store is only for the local demo.
 */
import { timingSafeEqual } from "node:crypto";
import { DEMO_DATA } from "@/lib/demo";
import { getServiceSupabase } from "@/lib/server-supabase";
import { PHONE_COOKIE, VERIFY_PREFIX, normalizePhone, type PhoneStart } from "./shared";

export * from "./shared";

const TTL_MIN = 15;
type MemEntry = { phone: string; name: string; code: string; exp: number; verified: boolean };
// globalThis so separate route bundles share the dev store.
const g = globalThis as unknown as { __rollrPhoneMem?: Map<string, MemEntry> };
const mem = (g.__rollrPhoneMem ??= new Map<string, MemEntry>());

export function phoneVerifyEnabled() {
  return Boolean(process.env.ROLLR_WHATSAPP_NUMBER && process.env.WHATSAPP_APP_SECRET && getServiceSupabase());
}

export function phoneDemoEnabled() {
  return DEMO_DATA && !process.env.ROLLR_WHATSAPP_NUMBER && !getServiceSupabase();
}

function sixDigits() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(100000 + (a[0] % 900000));
}

export async function startPhoneVerification(rawPhone: string, name: string): Promise<PhoneStart> {
  const phone = normalizePhone(rawPhone);
  const code = sixDigits();
  const biz = (process.env.ROLLR_WHATSAPP_NUMBER || "").replace(/\D/g, "");
  const waLink = biz ? `https://wa.me/${biz}?text=${encodeURIComponent(`${VERIFY_PREFIX} ${code}`)}` : null;
  const expiresAt = new Date(Date.now() + TTL_MIN * 60_000).toISOString();
  const svc = getServiceSupabase();
  if (svc) {
    const { data, error } = await svc
      .from("phone_verifications")
      .insert({ phone, name: name.slice(0, 120), code, expires_at: expiresAt })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: data.id, code, waLink, expiresAt, provider: "whatsapp_click" };
  }
  const id = crypto.randomUUID();
  mem.forEach((entry, key) => {
    if (entry.exp <= Date.now()) mem.delete(key);
  });
  mem.set(id, { phone, name, code, exp: Date.now() + TTL_MIN * 60_000, verified: false });
  return { id, code, waLink, expiresAt, provider: biz ? "whatsapp_click" : "demo" };
}

export async function phoneVerificationStatus(id: string): Promise<{ verified: boolean; phone?: string; name?: string }> {
  const svc = getServiceSupabase();
  if (svc) {
    const { data } = await svc
      .from("phone_verifications")
      .select("phone, name, verified_at")
      .eq("id", id)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (!data) return { verified: false };
    return { verified: Boolean(data.verified_at), phone: data.phone, name: data.name ?? undefined };
  }
  const m = mem.get(id);
  return m && m.exp > Date.now() ? { verified: m.verified, phone: m.phone, name: m.name } : { verified: false };
}

/** Called by the webhook for each inbound WhatsApp text. */
export async function confirmFromInbound(fromPhone: string, text: string): Promise<boolean> {
  const match = text.toUpperCase().match(new RegExp(`${VERIFY_PREFIX}\\s*(\\d{6})`));
  if (!match) return false;
  const phone = normalizePhone(fromPhone);
  const code = match[1];
  const svc = getServiceSupabase();
  if (svc) {
    const { data, error } = await svc
      .from("phone_verifications")
      .update({ verified_at: new Date().toISOString() })
      .eq("phone", phone)
      .eq("code", code)
      .is("verified_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("id");
    if (error) throw new Error("Could not confirm WhatsApp verification");
    return Boolean(data?.length);
  }
  for (const v of Array.from(mem.values())) {
    if (v.phone === phone && v.code === code && v.exp > Date.now()) {
      v.verified = true;
      return true;
    }
  }
  return false;
}

/** Demo/dev only: mark verified without WhatsApp. */
export function demoVerify(id: string) {
  const m = mem.get(id);
  if (!m || m.exp <= Date.now()) return false;
  m.verified = true;
  return true;
}

// ── signed cookie ───────────────────────────────────────────────────────
function secret() {
  return process.env.AUTH_PHONE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || (phoneDemoEnabled() ? "rollr-dev-only" : "");
}
async function hmac(data: string) {
  const signingSecret = secret();
  if (!signingSecret) return null;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(signingSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return Buffer.from(sig).toString("base64url");
}

/** A receipt ties a public derivative to the verified creator who uploaded it. */
export function signOnboardingPhoto(phone: string, url: string, fingerprint: string) {
  return hmac(JSON.stringify(["onboarding-photo", phone, url, fingerprint]));
}

export async function verifyOnboardingPhoto(phone: string, url: string, fingerprint: string, proof: string) {
  const expected = await signOnboardingPhoto(phone, url, fingerprint);
  return Boolean(expected && /^[\w-]{43}$/.test(proof) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(proof)));
}

export async function signPhoneCookie(phone: string, name: string, days = 30) {
  const exp = Date.now() + days * 86_400_000;
  const payload = Buffer.from(JSON.stringify({ p: phone, n: name.slice(0, 80), e: exp })).toString("base64url");
  const sig = await hmac(payload);
  return sig ? { value: `${payload}.${sig}`, maxAge: days * 86400 } : null;
}

export async function readVerifiedPhone(req: Request): Promise<{ phone: string; name: string } | null> {
  const raw = req.headers.get("cookie") || "";
  const m = raw.match(new RegExp(`(?:^|;\\s*)${PHONE_COOKIE}=([A-Za-z0-9_-]+)\\.([A-Za-z0-9_-]{43})(?:;|$)`));
  if (!m) return null;
  const [, payload, sig] = m;
  const expected = await hmac(payload);
  if (!expected || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const j = JSON.parse(Buffer.from(payload, "base64url").toString()) as { p: string; n: string; e: number };
    if (typeof j.p !== "string" || typeof j.n !== "string" || !Number.isFinite(j.e) || j.e <= Date.now()) return null;
    return { phone: j.p, name: j.n };
  } catch {
    return null;
  }
}
