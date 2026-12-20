import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  MessageSquare,
  Percent,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import { cn } from "@/lib/utils";

type CreatorPricingCtaProps = {
  /** Compact card for hero top-right */
  variant?: "hero" | "banner";
  className?: string;
};

export function CreatorPricingCta({
  variant = "hero",
  className,
}: CreatorPricingCtaProps) {
  if (variant === "hero") {
    return (
      <aside
        id="for-creators"
        className={cn(
          "relative w-full shrink-0 overflow-hidden border-y border-border bg-card p-4 sm:max-w-sm lg:w-[20.5rem] animate-rise",
          className
        )}
      >
        <div className="relative space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            For photographers &amp; editors
          </p>
          <div>
            <p className="text-sm font-semibold leading-snug tracking-tight text-foreground">
              Unlimited enquiries. Zero commission on every booking.{" "}
              <span className="font-mono text-amber">Listing free for {TRIAL_DAYS} days, then {PLAN_COPY.price}</span>
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Free tools for quotes, invoices and rate cards. Keep everything clients pay you.
            </p>
          </div>
          <ul className="space-y-1.5 text-sm text-muted-foreground">
            <li className="inline-flex w-full items-center gap-1.5">
              <Percent className="h-3 w-3 shrink-0 text-primary" />
              0% commission on bookings
            </li>
            <li className="inline-flex w-full items-center gap-1.5">
              <MessageSquare className="h-3 w-3 shrink-0 text-primary" />
              Unlimited client enquiries
            </li>
            <li className="inline-flex w-full items-center gap-1.5">
              <Briefcase className="h-3 w-3 shrink-0 text-primary" />
              Quotes · invoices · delivery kit
            </li>
            <li className="inline-flex w-full items-center gap-1.5">
              <Sparkles className="h-3 w-3 shrink-0 text-primary" />
              Shoot + edit on one profile
            </li>
          </ul>
          <div className="flex flex-col gap-1.5">
            <Button
              asChild
              size="sm"
              className="w-full font-semibold"
            >
              <Link href="/list">
                See full plan
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Link
              href="/tools"
              className="text-center text-sm font-medium text-primary hover:underline"
            >
              Preview free tools →
            </Link>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <section
      id="for-creators"
      className={cn(
        "relative overflow-hidden border-y border-border bg-card p-5 sm:p-7",
        className
      )}
    >
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
            For photographers &amp; editors
          </p>
          <p className="mt-1 text-lg font-semibold">
            Unlimited enquiries. Zero commission on every booking.{" "}
            <span className="font-mono text-amber">Listing free for {TRIAL_DAYS} days, then {PLAN_COPY.price}</span>
          </p>
        </div>
        <Button asChild className="font-semibold">
          <Link href="/list">
            See full plan
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
