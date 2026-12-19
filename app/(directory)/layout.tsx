import { ShortlistBar } from "@/components/shortlist/shortlist-bar";

export default function DirectoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="editorial-shell">
      {children}
      <ShortlistBar />
    </div>
  );
}
