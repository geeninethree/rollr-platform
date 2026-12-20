import type { Metadata } from "next";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { StartClientBrief } from "@/components/inquiry/start-client-brief";
import { readBriefPrefill } from "@/lib/brief-prefill";
import type { PageQuery } from "@/lib/directory-query";
import { loadDirectory } from "@/lib/public-directory";
import { DEMO_DATA } from "@/lib/demo";

type PageProps = { searchParams: Promise<PageQuery> };

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  return { title: (await searchParams).brief === "1" ? "Share your event details" : "List your work" };
}

/** First-run creator onboarding. One question per screen. Studio stays for later edits. */

export default async function StartPage({ searchParams: query }: PageProps) {
  const searchParams = await query;
  if (searchParams.brief === "1") {
    const { creators } = await loadDirectory();
    const initial = readBriefPrefill(searchParams);
    return <StartClientBrief key={JSON.stringify(initial)} creators={creators} initial={initial} />;
  }
  return (
    <OnboardingFlow
      resume={searchParams.resume === "1"}
      demo={DEMO_DATA && !process.env.NEXT_PUBLIC_SUPABASE_URL}
    />
  );
}
