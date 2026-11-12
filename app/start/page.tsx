import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { DEMO_DATA } from "@/lib/demo";

export const metadata: Metadata = {
  title: "List your work",
  robots: { index: false },
};

/** First-run creator onboarding. One question per screen. Studio stays for later edits. */
export default function StartPage({ searchParams }: { searchParams?: { step?: string; demo?: string } }) {
  const step = searchParams?.step ? Number(searchParams.step) : undefined;
  return (
    <OnboardingFlow
      initialStep={Number.isFinite(step) ? step : undefined}
      demo={DEMO_DATA && searchParams?.demo === "1"}
    />
  );
}
