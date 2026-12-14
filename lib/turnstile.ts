/**
 * Cloudflare Turnstile (free). Site key is public; secret is server-only.
 * Set both keys for live writes. Local builds without Supabase can skip it.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

export async function verifyTurnstile(
  token: string | undefined | null,
  ip?: string,
  action?: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production" && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return { ok: false, error: "Verification is unavailable. Try again later." };
    }
    return { ok: true, skipped: true };
  }
  if (!token) return { ok: false, error: "Please complete the check." };
  try {
    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    if (ip && ip !== "unknown") body.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      signal: AbortSignal.timeout(5000),
      body,
    });
    const j = (await r.json()) as { success?: boolean; action?: string };
    return r.ok && j.success && (!action || j.action === action)
      ? { ok: true }
      : { ok: false, error: "Check failed. Try again." };
  } catch {
    return { ok: false, error: "Couldn’t verify. Try again." };
  }
}
