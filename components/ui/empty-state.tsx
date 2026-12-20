import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  body: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  className?: string;
};

/**
 * One empty pattern for the whole product — calm, single primary action.
 */
export function EmptyState({
  title,
  body,
  primary,
  secondary,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "border-y border-line",
        "bg-card px-5 py-10 text-left sm:px-8 sm:py-14",
        className
      )}
    >
      <div className="max-w-xl space-y-3">
        <h3 className="text-3xl text-paper">
          {title}
        </h3>
        <p className="text-base leading-relaxed text-paper-dim">{body}</p>
        {(primary || secondary) && (
          <div className="flex flex-col items-stretch justify-start gap-2 pt-4 sm:flex-row sm:items-center">
            {primary && (
              <Button asChild className="font-semibold">
                <Link href={primary.href}>{primary.label}</Link>
              </Button>
            )}
            {secondary && (
              <Button asChild variant="ghost">
                <Link href={secondary.href}>{secondary.label}</Link>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
