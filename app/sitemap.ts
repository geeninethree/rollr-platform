import type { MetadataRoute } from "next";
import { DIRECTORY_CATEGORIES } from "@/lib/categories";
import { DEMO_DATA } from "@/lib/demo";
import { fetchPublishedShowcaseHandles } from "@/lib/directory";
import { getPublishedCreators } from "@/lib/mock-data";
import { siteOrigin } from "@/lib/site";
import { showcasePath } from "@/lib/showcase";
import { getSupabasePublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const client = getSupabasePublicClient();
  let published: string[] = [];
  if (client) {
    try {
      published = await fetchPublishedShowcaseHandles(client);
    } catch (error) {
      // Keep the sitemap valid (home + categories) even if the database is unreachable.
      console.warn("[sitemap] could not load creators:", error instanceof Error ? error.message : "unknown");
    }
  }
  const handles = DEMO_DATA && !published.length
    ? getPublishedCreators().map((creator) => creator.handle || creator.id)
    : published;
  // Area filters stay on the category pages, so they have no separate sitemap entries.
  const paths = ["/", "/list", "/invite", ...DIRECTORY_CATEGORIES.map((category) => category.href), ...handles.map(showcasePath)];
  const origin = siteOrigin();
  return paths.map((path) => ({ url: `${origin}${path}` }));
}
