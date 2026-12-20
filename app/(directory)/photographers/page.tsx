import { CategoryView } from "@/components/discover/category-view";
import type { PageQuery } from "@/lib/directory-query";
import { loadDirectory } from "@/lib/public-directory";
import { cityNames } from "@/lib/cities";

export const metadata = {
  title: `Photographers in ${cityNames}`,
  description: `Find photographers in ${cityNames}. Browse portfolios and packages. Send an enquiry directly.`,
  alternates: { canonical: "/photographers" },
};

export default async function PhotographersPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  return <CategoryView slug="photographers" query={await searchParams} {...await loadDirectory()} />;
}
