import { Badge } from "@/components/ui/badge";
import { listingStatusLabel } from "@/lib/portfolio";
import type { ListingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ListingStatusBadge({
  status,
  className,
}: {
  status: ListingStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "text-base font-medium",
        status === "published" &&
          "border-primary/40 bg-primary/10 text-primary",
        status === "pending_review" &&
          "border-line bg-card text-paper",
        status === "draft" && "border-border text-muted-foreground",
        status === "rejected" &&
          "border-destructive/40 bg-destructive/10 text-destructive",
        className
      )}
    >
      {listingStatusLabel(status)}
    </Badge>
  );
}
