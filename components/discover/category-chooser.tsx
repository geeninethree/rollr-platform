"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DIRECTORY_CATEGORIES, type CategoryDef } from "@/lib/categories";
import { pressScale, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Compact segmented chooser for category pages. Lives in the
 * (directory) layout so it persists across routes and the amber
 * highlight slides between Photographers / Videographers / Editors.
 */
export function CategoryTabs() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  return (
    <nav
      aria-label="Category"
      className="no-scrollbar -mx-4 flex overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <div className="flex rounded-full border border-border">
        {DIRECTORY_CATEGORIES.map((c) => {
          const active = pathname.startsWith(c.href);
          return (
            <Link
              key={c.slug}
              href={c.href}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-11 items-center gap-2 whitespace-nowrap px-3 py-2.5 text-sm font-semibold transition-colors duration-200 motion-safe:active:scale-[0.97] sm:px-5",
                active
                  ? "text-primary-foreground"
                  : "text-foreground/60 hover:text-foreground"
              )}
            >
              {active && (
                <motion.span
                  layoutId={reduce ? undefined : "category-highlight"}
                  transition={spring.snappy}
                  className="absolute inset-0 rounded-full bg-primary"
                />
              )}
              <span
                className={cn(
                  "relative font-mono text-[10px]",
                  active ? "text-primary-foreground/70" : "text-primary"
                )}
              >
                {c.frame}
              </span>
              <span className="relative">{c.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/**
 * Big chooser for the home page: three equal frames. Hover/focus slides
 * the amber frame-edge between them; press scales to 0.97.
 */
export function CategoryChooser({
  covers,
}: {
  covers: Partial<Record<CategoryDef["slug"], string>>;
}) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
      onMouseLeave={() => setHover(null)}
    >
      {DIRECTORY_CATEGORIES.map((c) => {
        const on = hover === c.slug;
        return (
          <motion.div
            key={c.slug}
            whileTap={reduce ? undefined : { scale: pressScale }}
            transition={spring.press}
          >
            <Link
              href={c.href}
              onMouseEnter={() => setHover(c.slug)}
              onFocus={() => setHover(c.slug)}
              className="group relative block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="relative flex items-stretch gap-0 overflow-hidden rounded-xl border border-border bg-card sm:block">
                <div className="media-frame relative aspect-square w-28 shrink-0 bg-secondary sm:aspect-[4/3] sm:w-full">
                  {covers[c.slug] && (
                    <Image
                      src={covers[c.slug]!}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 112px, 33vw"
                      className="object-cover grayscale-[35%] transition-[filter,transform] duration-300 ease-out-expo group-hover:grayscale-0 motion-safe:group-hover:scale-[1.02]"
                      priority
                    />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center p-4 [container-type:inline-size] sm:p-5">
                  <span className="frame-no">{c.frame}</span>
                  <span className="display-xl mt-1 text-[clamp(1rem,11cqi,2.4rem)] text-foreground [overflow-wrap:anywhere] sm:text-[3.2rem]">
                    {c.label}
                  </span>
                  <span className="mt-2 text-[13px] text-foreground/60">
                    {c.blurb}
                  </span>
                </div>
              </div>
              {on && (
                <motion.span
                  layoutId={reduce ? undefined : "chooser-highlight"}
                  transition={spring.snappy}
                  className="pointer-events-none absolute -inset-[3px] rounded-xl border-[3px] border-primary"
                  aria-hidden
                />
              )}
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
