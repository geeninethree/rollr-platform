import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { DEMO_DATA } from "@/lib/demo";

export const metadata: Metadata = {
  title: "List your work",
};

/** First-run creator onboarding. One question per screen. Studio stays for later edits. */
type PageProps = { searchParams: Promise<{ resume?: string }> };

export default async function StartPage({ searchParams: query }: PageProps) {
  const searchParams = await query;
  return (
    <OnboardingFlow
      resume={searchParams.resume === "1"}
      demo={DEMO_DATA && !process.env.NEXT_PUBLIC_SUPABASE_URL}
    />
  );
}
