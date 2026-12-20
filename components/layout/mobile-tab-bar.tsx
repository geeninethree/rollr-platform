"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, Clapperboard, Home, Scissors, User } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
  { href: "/photographers", label: "Photo", icon: Camera, match: (p: string) => p.startsWith("/photographers") },
  { href: "/videographers", label: "Video", icon: Clapperboard, match: (p: string) => p.startsWith("/videographers") },
  { href: "/editors", label: "Editors", icon: Scissors, match: (p: string) => p.startsWith("/editors") },
  { href: "/my-briefs", label: "Enquiries", icon: User, match: (p: string) => p.startsWith("/my-briefs") || p.startsWith("/inbox") },
];

/** iOS-style bottom tab bar, mobile only. Hidden on profile, auth and studio pages. */
export function MobileTabBar() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const hidden =
    pathname.startsWith("/creators/") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/studio");
  if (hidden) return null;
  return (
    <nav
      aria-label="Tabs"
      className="mobile-tabs fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid h-16 grid-cols-5">
        {TABS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href} className="relative">
              <Link
                href={href}
                aria-label={label === "Photo" ? "Photographers" : label === "Video" ? "Videographers" : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider transition-colors duration-200 motion-safe:active:scale-[0.97]",
                  active ? "text-primary" : "text-paper-dim"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={reduce ? undefined : "tab-indicator"}
                    transition={spring.snappy}
                    className="absolute inset-x-4 top-0 h-[2px] bg-primary"
                  />
                )}
                <Icon className="h-5 w-5" strokeWidth={1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
