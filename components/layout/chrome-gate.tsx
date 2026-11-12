"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Showcase pages (/@handle, /c/handle) and onboarding render without app chrome. */
export function isChromeless(pathname: string | null) {
  if (!pathname) return false;
  return pathname.startsWith("/@") || pathname.startsWith("/c/") || pathname.startsWith("/start") || pathname.startsWith("/s/");
}

export function ChromeGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isChromeless(pathname)) return null;
  return <>{children}</>;
}
