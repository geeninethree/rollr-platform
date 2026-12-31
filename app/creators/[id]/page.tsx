import { SAMPLE_PROFILE_LABEL, SAMPLE_PROFILE_NOTE } from "@/lib/sample-profile";
import { notFound, permanentRedirect } from "next/navigation";
import { CreatorProfile } from "@/components/creators/creator-profile";
import { DEMO_DATA } from "@/lib/demo";
import { fetchCreatorById } from "@/lib/directory";
import { getCreatorById } from "@/lib/mock-data";
import { showcasePath } from "@/lib/showcase";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { ServiceMode } from "@/lib/types";
import { listingStatusLabel } from "@/lib/user-messages";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; from?: string }>;
};

/** Live creator, or a sample creator when NEXT_PUBLIC_DEMO_DATA=1 (local review only). */
async function loadCreator(id: string) {
  const supabase = await getSupabaseServerClient();
  if (supabase) {
    const { creator } = await fetchCreatorById(supabase, id);
    if (creator || !DEMO_DATA) return creator;
  }
  return DEMO_DATA ? (getCreatorById(id) ?? null) : null;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Pick<PageProps, "params">) {
  const { id } = await params;
  const creator = await loadCreator(id);
  if (!creator) return { title: "ROLLR profile" };
  return {
    title: creator.is_sample ? `${creator.full_name} · ${SAMPLE_PROFILE_LABEL}` : creator.full_name,
    description: creator.is_sample ? SAMPLE_PROFILE_NOTE : creator.bio ?? creator.tagline,
  };
}

export default async function CreatorProfilePage({
  params,
  searchParams: query,
}: PageProps) {
  const { id } = await params;
  const creator = await loadCreator(id);
  if (!creator) notFound();
  const { tab: tabParam, from } = await query;
  // Published creators live at their showcase URL; old links redirect.
  if (creator.listing_status === "published") {
    const destination = showcasePath(creator.handle || creator.id);
    const search = new URLSearchParams();
    if (tabParam === "edit" || tabParam === "shoot") search.set("tab", tabParam);
    if (from === "videographers") search.set("from", from);
    permanentRedirect(search.size ? `${destination}?${search}` : destination);
  }

  // Directory only lists published; direct URL allows admin preview of pending.
  const initialTab: ServiceMode | undefined =
    tabParam === "edit" || tabParam === "shoot" ? tabParam : undefined;

  return (
    <>
      <div className="border-b border-primary/40 px-4 py-2 text-center font-mono text-[11px] uppercase tracking-wider text-primary">
        Preview only —{" "}
        <strong>{listingStatusLabel(creator.listing_status)}</strong>. Not
        shown in the public directory yet.
      </div>
      <CreatorProfile
        creator={creator}
        initialTab={initialTab}
        from={from === "videographers" ? "videographers" : undefined}
      />
    </>
  );
}
