"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Turnstile } from "@/components/security/turnstile";
import { Button } from "@/components/ui/button";
import { normalizePhone, type PhoneStart } from "@/lib/auth-phone/shared";
import { spring } from "@/lib/motion";
import { TURNSTILE_SITE_KEY } from "@/lib/turnstile";

export function ClientOnboarding({ onVerified }: { onVerified: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [attempt, setAttempt] = useState<PhoneStart | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [challenge, setChallenge] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const questionId = useId();
  const reduce = useReducedMotion();

  useEffect(() => { heading.current?.focus(); }, [step]);

  const check = useCallback(async (id: string, signal?: AbortSignal) => {
    const response = await fetch(`/api/auth-phone/status?id=${encodeURIComponent(id)}`, { signal });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Couldn’t check WhatsApp. Try again.");
    if (result.verified) onVerified();
    return result.verified === true;
  }, [onVerified]);

  useEffect(() => {
    if (attempt?.provider !== "whatsapp_click") return;
    const controller = new AbortController();
    let checking = false;
    const poll = async () => {
      if (checking || document.visibilityState === "hidden") return;
      if (Date.now() >= Date.parse(attempt.expiresAt)) {
        setError("This code expired. Go back to get a new one.");
        clearInterval(timer);
        return;
      }
      checking = true;
      try {
        if (await check(attempt.id, controller.signal)) clearInterval(timer);
      } catch {
        // A temporary connection failure can recover on the next check.
      } finally {
        checking = false;
      }
    };
    const timer = window.setInterval(() => void poll(), 3000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [attempt, check]);

  async function next(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (step === 0) {
      if (!name.trim()) setError("Enter your name.");
      else setStep(1);
      return;
    }
    if (!/^\d{11,15}$/.test(normalizePhone(phone))) {
      setError("Enter a valid WhatsApp number with its country code.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/auth-phone/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, turnstile: token }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Couldn’t start the WhatsApp check.");
      setAttempt(result);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t connect. Try again.");
    } finally {
      setBusy(false);
      setToken("");
      setChallenge((value) => value + 1);
    }
  }

  async function finish() {
    if (!attempt || busy) return;
    setError("");
    setBusy(true);
    try {
      if (attempt.provider === "demo") {
        const response = await fetch("/api/auth-phone/demo-verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: attempt.id }),
        });
        if (!(await response.json()).ok) throw new Error("This check expired. Go back to get a new one.");
      }
      if (!await check(attempt.id)) setError("Send the code in WhatsApp, then try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t check WhatsApp. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 py-4">
      <div className="h-[3px] bg-line" aria-hidden="true">
        <motion.div className="h-full origin-left bg-primary" animate={{ scaleX: (step + 1) / 3 }}
          initial={false} transition={reduce ? { duration: 0 } : spring.sheet} />
      </div>
      <motion.section key={step} initial={reduce ? false : { opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }} transition={reduce ? { duration: 0 } : spring.sheet}>
        <h2 id={questionId} ref={heading} tabIndex={-1} className="display-xl text-3xl sm:text-5xl">
          {["What’s your name?", "What’s your WhatsApp number?", "Verify your number"][step]}
        </h2>
        {attempt ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-muted-foreground">{attempt.provider === "demo"
              ? "Try the verification step here."
              : "Open WhatsApp and send the code from the number you entered."}</p>
            <div className="flex flex-wrap gap-2">
              {attempt.waLink && (
                <Button asChild className="min-h-11 bg-whatsapp text-ink hover:bg-whatsapp/90">
                  <a href={attempt.waLink} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
                </Button>
              )}
              <Button type="button" className="min-h-11" variant={attempt.waLink ? "outline" : "default"}
                disabled={busy} onClick={() => void finish()}>
                {attempt.provider === "demo" ? "Verify in demo" : "I sent the code"}
              </Button>
            </div>
          </div>
        ) : (
          <form className="mt-4 space-y-4" onSubmit={(event) => void next(event)}>
            <input aria-labelledby={questionId} required maxLength={step === 0 ? 80 : 32}
              className="h-16 w-full border-b-2 border-line bg-transparent text-xl font-semibold outline-none focus:border-primary"
              type={step === 0 ? "text" : "tel"} autoComplete={step === 0 ? "name" : "tel"}
              value={step === 0 ? name : phone}
              onChange={(event) => (step === 0 ? setName : setPhone)(event.target.value)} />
            {step === 1 && <Turnstile key={challenge} onToken={setToken} action="phone_verify" />}
            <Button type="submit" className="min-h-11" disabled={busy || (step === 1 && Boolean(TURNSTILE_SITE_KEY) && !token)}>
              Continue
            </Button>
          </form>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
        {step > 0 && (
          <Button type="button" variant="ghost" className="mt-2 min-h-11" disabled={busy} onClick={() => {
            setAttempt(null);
            setError("");
            setStep((value) => value - 1);
          }}>Back</Button>
        )}
      </motion.section>
    </div>
  );
}
