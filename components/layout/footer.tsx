import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { DIRECTORY_CATEGORIES } from "@/lib/categories";
import { CITIES } from "@/lib/cities";
import { EditorialReveal } from "@/components/ui/editorial-reveal";

const groups = [
  { title: "Directory", links: [...DIRECTORY_CATEGORIES, { href: "/job-board", label: "Job board" }] },
  { title: "List your work", links: [
    { href: "/list", label: "List your work" },
    { href: "/invite", label: "Invite a friend" },
    { href: "/guides/creators", label: "Guide to listing your work" },
    { href: "/tools", label: "Free tools" },
  ] },
  { title: "Information", links: [
    { href: "/guides/clients", label: "Client guide" },
    { href: "/terms", label: "Terms" },
    { href: "/privacy", label: "Privacy" },
    { href: "/refunds", label: "Refunds" },
  ] },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <EditorialReveal className="editorial-shell py-10">
        <div className="grid gap-8 md:grid-cols-[1fr_2fr]">
          <div className="space-y-3">
            <Logo size="sm" />
            <p className="editorial-meta">{CITIES.map((city) => city.name).join(" & ")} · 0% commission</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            {groups.map(({ title, links }) => (
              <div key={title}>
                <h2 className="editorial-meta text-primary">{title}</h2>
                <ul className="mt-2">
                  {links.map(({ href, label }) => (
                    <li key={href}><Link href={href} className="inline-flex min-h-11 items-center text-sm text-muted-foreground hover:text-foreground">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <p className="mt-6 border-t border-line pt-4 editorial-meta">© {new Date().getFullYear()} ROLLR</p>
      </EditorialReveal>
    </footer>
  );
}
