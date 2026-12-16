import { DEMO_DATA } from "@/lib/demo";
import type { OnboardingSnapshot } from "@/lib/onboarding";
import type { CreatorCardModel } from "@/lib/types";

const globals = globalThis as typeof globalThis & {
  rollrOnboardingDemo?: {
    drafts: Map<string, OnboardingSnapshot>;
    listings: Map<string, CreatorCardModel>;
    photos: Map<string, Uint8Array<ArrayBuffer>>;
    trialIdentities: Set<string>;
  };
};

export const onboardingDemo = globals.rollrOnboardingDemo ??= {
  drafts: new Map(), listings: new Map(), photos: new Map(), trialIdentities: new Set(),
};

export function demoOnboardingCreator(handle: string) {
  if (!DEMO_DATA || process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  return onboardingDemo.listings.get(handle) ?? null;
}
