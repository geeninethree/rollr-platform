import "server-only";
import { cache } from "react";
import { fetchPublishedCreators } from "@/lib/directory";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { DEMO_DATA } from "@/lib/demo";
import { getPublishedCreators } from "@/lib/mock-data";

export const loadDirectory = cache(async () => {
  const client = getSupabasePublicClient();
  const result = client
    ? await fetchPublishedCreators(client)
    : { creators: [], error: "Directory unavailable" };
  if (DEMO_DATA && !result.creators.length) {
    return { creators: getPublishedCreators(), error: null };
  }
  return {
    creators: result.creators,
    error: result.error ? "Could not load creators. Please try again." : null,
  };
});
