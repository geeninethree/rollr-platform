import { CategoryView } from "@/components/discover/category-view";
import type { PageQuery } from "@/lib/directory-query";
import { loadDirectory } from "@/lib/public-directory";
import { cityNames } from "@/lib/cities";

export const metadata = {
  title: `Editors in ${cityNames}`,
  description: `Find editors in ${cityNames}. Browse portfolios and packages. Send an enquiry directly.`,
  alternates: { canonical: "/editors" },
};

export default async function EditorsPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  return <CategoryView slug="editors" query={await searchParams} {...await loadDirectory()} />;
}
