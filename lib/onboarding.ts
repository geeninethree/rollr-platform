"use client";

import type { ShootMedium } from "@/lib/types";

/** Draft saved on this device. */
export type OnboardingDraft = {
  role?: "photographer" | "videographer" | "editor";
  ruleId?: string;
  name?: string;
  areas: string[];
  uploads: { id: string; url: string; name: string }[];
  clips?: string[];
  filmLink?: string;
  galleryLink?: string;
  instagram?: string;
  website?: string;
  price?: number;
  whatsapp?: string;
  busy: string[];
  sinceYear?: number;
  knownFor: string[];
  clients?: string;
  gear?: string;
  step: number;
  savedAt?: string;
};

const KEY = "rollr.onboarding.v1";

export const EMPTY_DRAFT: OnboardingDraft = { areas: [], uploads: [], busy: [], knownFor: [], step: 0 };

export function loadDraft(demo = false): OnboardingDraft {
  if (typeof window === "undefined") return EMPTY_DRAFT;
  try {
    const raw = localStorage.getItem(demo ? `${KEY}.demo` : KEY);
    if (!raw) return EMPTY_DRAFT;
    const d = JSON.parse(raw);
    // object URLs don't survive reloads; real uploads are server URLs
    return { ...EMPTY_DRAFT, ...d, uploads: (d.uploads || []).filter((u: { url: string }) => !u.url.startsWith("blob:")) };
  } catch {
    return EMPTY_DRAFT;
  }
}

export function saveDraft(d: OnboardingDraft, demo = false): boolean {
  try {
    localStorage.setItem(demo ? `${KEY}.demo` : KEY, JSON.stringify({ ...d, savedAt: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

export function mediumFor(role: OnboardingDraft["role"]): ShootMedium | "edit" {
  return role === "editor" ? "edit" : role === "videographer" ? "video" : "photo";
}
