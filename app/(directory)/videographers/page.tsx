import { CategoryView } from "@/components/discover/category-view";
import type { PageQuery } from "@/lib/directory-query";
import { loadDirectory } from "@/lib/public-directory";
import { cityNames } from "@/lib/cities";

export const metadata = {
  title: `Videographers in ${cityNames}`,
  description: `Find videographers in ${cityNames}. Browse portfolios and packages. Send an enquiry directly.`,
  alternates: { canonical: "/videographers" },
};

export default async function VideographersPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  return <CategoryView slug="videographers" query={await searchParams} {...await loadDirectory()} />;
}
