import { CreatorCard } from "@/components/creators/creator-card";
import { EmptyState } from "@/components/ui/empty-state";
import type { CreatorCardModel, ServiceMode, ShootMedium } from "@/lib/types";

type CreatorGridProps = {
  creators: CreatorCardModel[];
  surface?: ServiceMode;
  medium?: ShootMedium;
  categories?: string[];
  eventDate?: string;
  onClearFilters?: () => void;
  emptyTitle?: string;
  emptyBody?: string;
};

export function CreatorGrid({
  creators,
  surface = "shoot",
  medium,
  categories,
  eventDate,
  onClearFilters,
  emptyTitle = "No creators match",
  emptyBody = "Try another area, category, or clear filters.",
}: CreatorGridProps) {
  if (creators.length === 0) {
    return (
      <div className="space-y-4">
        <EmptyState title={emptyTitle} body={emptyBody} className="py-14" />
        {onClearFilters && (
          <div className="text-center">
            <button
              type="button"
              onClick={onClearFilters}
              className="font-mono text-xs uppercase tracking-wider text-foreground/60 underline-offset-4 hover:text-foreground hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-14">
      {creators.map((creator, i) => (
        <div key={creator.id} className="min-w-0">
          <CreatorCard
            creator={creator}
            surface={surface}
            medium={medium}
            categories={categories}
            eventDate={eventDate}
            index={i}
          />
        </div>
      ))}
    </div>
  );
}
