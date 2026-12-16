import { getServiceSupabase, rateLimit as memoryLimit } from "@/lib/server-supabase";

/**
 * Shared rate limit: Postgres fixed window (rate_limit_hit, 00023) when the
 * service role is configured, else per-instance memory (dev only).
 */
export async function limit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const svc = getServiceSupabase();
  if (svc) {
    const { data, error } = await svc.rpc("rate_limit_hit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (!error) return data === true;
    console.warn("[rate-limit] database unavailable", error.code);
    return false;
  }
  return memoryLimit(key, max, windowSeconds * 1000).ok;
}

/** Keep raw IP addresses and phone numbers out of the rate limit table. */
export async function hashRateKey(value: string): Promise<string> {
  const salt = process.env.RATE_LIMIT_SALT || "rollr";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${value}`));
  return Array.from(new Uint8Array(buf).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}
