/**
 * Cloudflare Turnstile (free). Site key is public; secret is server-only.
 * Without TURNSTILE_SECRET_KEY verification is skipped (local/dev) and the
 * response says so — set both keys in production.
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

export async function verifyTurnstile(
  token: string | undefined | null,
  ip?: string
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true, skipped: true };
  if (!token) return { ok: false, error: "Please complete the check." };
  try {
    const body = new FormData();
    body.append("secret", secret);
    body.append("response", token);
    if (ip && ip !== "unknown") body.append("remoteip", ip);
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const j = (await r.json()) as { success?: boolean };
    return j.success ? { ok: true } : { ok: false, error: "Check failed. Try again." };
  } catch {
    return { ok: false, error: "Couldn’t verify. Try again." };
  }
}
