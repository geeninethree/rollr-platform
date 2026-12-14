/** Shared (client-safe) bits of the phone auth adapter. */
export const PHONE_COOKIE = "rollr_phone";
export const PHONE_ATTEMPT_COOKIE = "rollr_phone_attempt";
export const VERIFY_PREFIX = "ROLLR";

export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 10) d = "91" + d; // India default
  if (d.startsWith("0") && d.length === 11) d = "91" + d.slice(1);
  return d;
}

export function maskPhone(d: string): string {
  return d.length < 6 ? d : `+${d.slice(0, 2)} ••••• ${d.slice(-5)}`;
}

export type PhoneStart = {
  id: string;
  code: string;
  waLink: string | null;
  expiresAt: string;
  provider: "whatsapp_click" | "demo";
};
