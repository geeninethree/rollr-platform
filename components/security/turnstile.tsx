"use client";

import { useEffect, useRef } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/turnstile";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

/** Invisible-by-default Turnstile. No site key → reports "" (server skips). */
export function Turnstile({ onToken, action }: { onToken: (t: string) => void; action?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) {
      onToken("");
      return;
    }
    let id: string | undefined;
    let script: HTMLScriptElement | null = null;
    const mount = () => {
      if (id !== undefined || !ref.current || !window.turnstile) return;
      id = window.turnstile.render(ref.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action,
        theme: "dark",
        appearance: "interaction-only",
        callback: (t: string) => onToken(t),
        "expired-callback": () => onToken(""),
      });
    };
    if (window.turnstile) mount();
    else {
      script = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
      if (!script) {
        script = document.createElement("script");
        script.src = SRC;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", mount);
    }
    return () => {
      script?.removeEventListener("load", mount);
      if (id !== undefined && window.turnstile) window.turnstile.remove(id);
    };
  }, [onToken, action]);
  return <div ref={ref} className="min-h-0" />;
}
