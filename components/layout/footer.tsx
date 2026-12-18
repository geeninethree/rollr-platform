import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { cityNames } from "@/lib/cities";

const links = [
  { href: "/photographers", label: "Photographers" },
  { href: "/videographers", label: "Videographers" },
  { href: "/editors", label: "Editors" },
  { href: "/job-board", label: "Job board" },
  { href: "/list", label: "List your work" },
  { href: "/guides/clients", label: "Client guide" },
  { href: "/guides/creators", label: "Creator guide" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refunds", label: "Refunds" },
];

/** Slim footer: one row of links, one line of fine print. */
export function Footer() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="page-shell flex flex-col gap-4 py-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <Logo size="sm" />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {cityNames} · 0% commission
          </span>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-foreground/60">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="page-shell pb-5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        © {new Date().getFullYear()} ROLLR · Alpha · See Terms for platform role &amp; liability
      </div>
    </footer>
  );
}
