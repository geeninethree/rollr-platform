import { CategoryView } from "@/components/discover/category-view";
import { loadDirectory } from "@/lib/public-directory";
import { cityNames } from "@/lib/cities";

export const metadata = {
  title: `Photographers in ${cityNames}`,
  description: `Find photographers in ${cityNames}. Browse portfolios and packages. Send a brief directly.`,
  alternates: { canonical: "/photographers" },
};

export default async function PhotographersPage() {
  return <CategoryView slug="photographers" {...await loadDirectory()} />;
}
