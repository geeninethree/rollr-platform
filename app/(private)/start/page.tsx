import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { DEMO_DATA } from "@/lib/demo";

export const metadata: Metadata = {
  title: "List your work",
};

/** First-run creator onboarding. One question per screen. Studio stays for later edits. */
type PageProps = { searchParams: Promise<{ step?: string; demo?: string }> };

export default async function StartPage({ searchParams: query }: PageProps) {
  const searchParams = await query;
  const step = searchParams?.step ? Number(searchParams.step) : undefined;
  return (
    <OnboardingFlow
      initialStep={Number.isFinite(step) ? step : undefined}
      demo={DEMO_DATA && searchParams?.demo === "1"}
    />
  );
}
