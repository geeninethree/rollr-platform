import { notFound, permanentRedirect } from "next/navigation";
import { CreatorProfile } from "@/components/creators/creator-profile";
import { DEMO_DATA } from "@/lib/demo";
import { fetchCreatorById } from "@/lib/directory";
import { getCreatorById } from "@/lib/mock-data";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { ServiceMode } from "@/lib/types";
import { listingStatusLabel } from "@/lib/user-messages";

type PageProps = {
  params: { id: string };
  searchParams?: { tab?: string; from?: string };
};

/** Live creator, or a sample creator when NEXT_PUBLIC_DEMO_DATA=1 (local review only). */
async function loadCreator(id: string) {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { creator } = await fetchCreatorById(supabase, id);
    if (creator || !DEMO_DATA) return creator;
  }
  return DEMO_DATA ? (getCreatorById(id) ?? null) : null;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps) {
  const creator = await loadCreator(params.id);
  if (!creator) return { title: "Creator" };
  return {
    title: creator.full_name,
    description: creator.bio ?? creator.tagline,
  };
}

export default async function CreatorProfilePage({
  params,
  searchParams,
}: PageProps) {
  const creator = await loadCreator(params.id);
  if (!creator) notFound();
  // Published creators live at their showcase URL; old links redirect.
  if (creator.handle && creator.listing_status === "published") {
    permanentRedirect(`/@${creator.handle}`);
  }

  // Directory only lists published; direct URL allows admin preview of pending.
  const tabParam = searchParams?.tab;
  const initialTab: ServiceMode | undefined =
    tabParam === "edit" || tabParam === "shoot" ? tabParam : undefined;

  return (
    <>
      {creator.listing_status !== "published" && (
        <div className="border-b border-primary/40 px-4 py-2 text-center font-mono text-[11px] uppercase tracking-wider text-primary">
          Preview only —{" "}
          <strong>{listingStatusLabel(creator.listing_status)}</strong>. Not
          shown in the public directory yet.
        </div>
      )}
      <CreatorProfile
        creator={creator}
        initialTab={initialTab}
        from={searchParams?.from === "videographers" ? "videographers" : undefined}
      />
    </>
  );
}
