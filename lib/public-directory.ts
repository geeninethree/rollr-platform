import "server-only";
import { cache } from "react";
import { unstable_noStore as noStore } from "next/cache";
import { fetchPublishedCreators } from "@/lib/directory";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { DEMO_DATA } from "@/lib/demo";
import { getPublishedCreators } from "@/lib/mock-data";

export const loadDirectory = cache(async () => {
  noStore();
  const client = getSupabasePublicClient();
  const result = client
    ? await fetchPublishedCreators(client)
    : { creators: [], error: "Directory unavailable" };
  if (DEMO_DATA && !result.creators.length) {
    return { creators: getPublishedCreators(), error: null, demo: true };
  }
  return {
    creators: result.creators,
    demo: false,
    error: result.error ? "Could not load creators. Please try again." : null,
  };
});
