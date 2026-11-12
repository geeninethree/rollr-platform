import { CategoryTabs } from "@/components/discover/category-chooser";
import { ShortlistBar } from "@/components/shortlist/shortlist-bar";

/**
 * Shared shell for /photographers, /videographers, /editors.
 * Persisting the tabs here lets the highlight slide between routes.
 */
export default function DirectoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="page-shell pt-5 sm:pt-8">
      <CategoryTabs />
      {children}
      <ShortlistBar />
    </div>
  );
}
