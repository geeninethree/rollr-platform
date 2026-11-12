import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  href?: string | null;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
};

/**
 * ROLLR mark — dark pill + wordmark with film-reel gold "O"
 * Matches design language from approved mock (#10).
 */
export function LogoMark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg" ? "h-9 w-9" : size === "md" ? "h-8 w-8" : "h-7 w-7";
  const letter =
    size === "lg" ? "text-sm" : size === "md" ? "text-xs" : "text-[10px]";
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-primary text-primary-foreground",
        dim,
        className
      )}
      aria-hidden
    >
      <span
        className={cn(
          "relative font-black text-primary-foreground",
          letter
        )}
      >
        R
      </span>
    </span>
  );
}

/** Wordmark with gold film-reel O */
export function LogoWordmark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const word =
    size === "lg" ? "text-lg" : size === "md" ? "text-base" : "text-sm";
  const oSize =
    size === "lg" ? "h-[0.95em] w-[0.95em]" : size === "md" ? "h-[0.9em] w-[0.9em]" : "h-[0.85em] w-[0.85em]";

  return (
    <span
      className={cn(
        "inline-flex items-center font-black uppercase tracking-[0.06em] text-foreground [font-stretch:75%]",
        word,
        className
      )}
    >
      R
      <span
        className={cn(
          "relative mx-[0.04em] inline-flex shrink-0 items-center justify-center text-primary",
          oSize
        )}
        aria-hidden
        style={{ maxHeight: "1.1em", maxWidth: "1.1em" }}
      >
        {/* Film reel O — no root fill (prevents giant gold blob if size CSS fails) */}
        <svg
          viewBox="0 0 24 24"
          className="block h-full w-full max-h-[1.1em] max-w-[1.1em]"
          fill="none"
          aria-hidden
        >
          <circle
            cx="12"
            cy="12"
            r="9.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <circle cx="12" cy="12" r="3.2" fill="currentColor" />
          <circle cx="12" cy="5.2" r="1.15" fill="currentColor" />
          <circle cx="12" cy="18.8" r="1.15" fill="currentColor" />
          <circle cx="5.2" cy="12" r="1.15" fill="currentColor" />
          <circle cx="18.8" cy="12" r="1.15" fill="currentColor" />
          <circle cx="7.1" cy="7.1" r="1" fill="currentColor" />
          <circle cx="16.9" cy="7.1" r="1" fill="currentColor" />
          <circle cx="7.1" cy="16.9" r="1" fill="currentColor" />
          <circle cx="16.9" cy="16.9" r="1" fill="currentColor" />
        </svg>
      </span>
      LLR
    </span>
  );
}

export function Logo({
  className,
  href = "/",
  showWordmark = true,
  size = "md",
}: LogoProps) {
  const inner = (
    <span
      className={cn(
        "group inline-flex items-center gap-0",
        className
      )}
    >
      {showWordmark ? (
        <LogoWordmark size={size} />
      ) : (
        <LogoMark size={size} />
      )}
    </span>
  );

  if (href === null) return inner;
  return (
    <Link
      href={href}
      className="shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {inner}
    </Link>
  );
}
