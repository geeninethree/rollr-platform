"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Turnstile } from "@/components/security/turnstile";
import { normalizePhone, type PhoneStart } from "@/lib/auth-phone/shared";
import { TURNSTILE_SITE_KEY } from "@/lib/turnstile";

const KEY = "rollr.signup.phone";
const primary = "flex min-h-12 w-full items-center justify-center rounded-sm bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50";

export function SignupPhone({ name, onVerified }: { name: string; onVerified: (newListing?: boolean) => Promise<void> }) {
  const [phone, setPhone] = useState("");
  const [attempt, setAttempt] = useState<PhoneStart | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [challenge, setChallenge] = useState(0);
  const [newListing, setNewListing] = useState(false);
  const checking = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      if (saved?.phone) setPhone(saved.phone);
      if (saved?.newListing) setNewListing(true);
      if (Date.parse(saved?.attempt?.expiresAt) > Date.now()) setAttempt(saved.attempt);
    } catch {
      // The number can be entered again if session storage is unavailable.
    }
  }, []);

  function remember(value: string, check: PhoneStart | null) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ phone: value, attempt: check, newListing }));
    } catch {
      // Verification also works without session storage.
    }
  }

  const check = useCallback(async (id: string, signal?: AbortSignal) => {
    if (checking.current) return false;
    checking.current = true;
    try {
      const response = await fetch(`/api/auth-phone/status?id=${encodeURIComponent(id)}`, { signal, cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn’t check WhatsApp. Try again.");
      if (!data.verified || signal?.aborted) return false;
      await onVerified(newListing);
      try { sessionStorage.removeItem(KEY); } catch { /* Optional storage. */ }
      return true;
    } finally {
      checking.current = false;
    }
  }, [newListing, onVerified]);

  useEffect(() => {
    if (!attempt || attempt.provider === "demo") return;
    const controller = new AbortController();
    const poll = async () => {
      if (document.visibilityState === "hidden") return;
      if (Date.now() >= Date.parse(attempt.expiresAt)) {
        setError("The code expired. Get a new code.");
        window.clearInterval(timer);
        return;
      }
      try {
        if (await check(attempt.id, controller.signal)) window.clearInterval(timer);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Couldn’t check WhatsApp.");
      }
    };
    const timer = window.setInterval(() => void poll(), 2000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [attempt, check]);

  async function start(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!/^\d{11,15}$/.test(normalizePhone(phone))) {
      setError("Enter your number with the country code.");
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth-phone/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, name: name.trim() || "Freelancer", turnstile: token }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn’t start verification.");
      setAttempt(data);
      remember(phone, data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t connect. Try again.");
    } finally {
      setPending(false);
      setToken("");
      setChallenge((value) => value + 1);
    }
  }

  async function demoVerify() {
    if (!attempt || pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth-phone/demo-verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: attempt.id }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok || !await check(attempt.id)) throw new Error("Get a new code and try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t verify. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-paper-dim">You’ll use this to sign in. Your number stays private.</p>
      {attempt ? (
        <>
          {attempt.waLink ? (
            <>
              <a href={attempt.waLink} target="_blank" rel="noopener noreferrer" className={`${primary} bg-whatsapp text-ink`}>
                Open WhatsApp
              </a>
              <p role="status" className="text-sm text-paper-dim">Send the code in WhatsApp, then come back. This page will move on by itself.</p>
            </>
          ) : (
            <button type="button" className={primary} disabled={pending} onClick={() => void demoVerify()}>
              {pending ? "Checking…" : "Verify in demo"}
            </button>
          )}
          <button type="button" className="min-h-12 text-sm underline" disabled={pending} onClick={() => {
            setAttempt(null);
            setError("");
            remember(phone, null);
          }}>Change number or get a new code</button>
        </>
      ) : (
        <form className="space-y-4" onSubmit={(event) => void start(event)}>
          <input type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" autoFocus
            aria-label="WhatsApp number" value={phone} maxLength={32} placeholder="+91"
            className="min-h-12 w-full rounded-md border border-input bg-card px-3 font-mono text-base outline-none focus:border-primary"
            onChange={(event) => {
              setPhone(event.target.value);
              remember(event.target.value, null);
            }} />
          <Turnstile key={challenge} onToken={setToken} action="phone_verify" />
          <label className="flex min-h-12 items-center gap-2 text-sm text-paper-dim">
            <input type="checkbox" checked={newListing} onChange={(event) => setNewListing(event.target.checked)} />
            Start a new listing if this number already has one
          </label>
          <button type="submit" className={primary} disabled={pending || (Boolean(TURNSTILE_SITE_KEY) && !token)}>
            {pending ? "Getting your code…" : "Get my code"}
          </button>
        </form>
      )}
      {error && <p role="alert" className="text-sm">{error}</p>}
    </div>
  );
}
