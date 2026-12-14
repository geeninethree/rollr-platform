import { CategoryView } from "@/components/discover/category-view";
import { loadDirectory } from "@/lib/public-directory";
import { cityNames } from "@/lib/cities";

export const metadata = {
  title: `Videographers in ${cityNames}`,
  description: `Find videographers in ${cityNames}. Browse portfolios and packages. Send a brief directly.`,
  alternates: { canonical: "/videographers" },
};

export default async function VideographersPage() {
  return <CategoryView slug="videographers" {...await loadDirectory()} />;
}
