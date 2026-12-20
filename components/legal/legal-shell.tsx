import Link from "next/link";
import type { ReactNode } from "react";

const legalLinks = [
  ["/", "Back to ROLLR"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy"],
  ["/refunds", "Refunds"],
  ["/guides/clients", "Client guide"],
  ["/guides/creators", "Guide to listing your work"],
];

export function LegalShell({
  title,
  updated,
  section = "Legal",
  children,
}: {
  title: string;
  updated: string;
  section?: string;
  children: ReactNode;
}) {
  return (
    <article className="editorial-shell editorial-spread">
      <header className="border-b border-line pb-6">
        <p className="editorial-meta mb-3 uppercase text-primary">{section}</p>
        <h1 className="editorial-title">{title}</h1>
        <p className="mt-4 text-paper-dim">Last updated <span className="font-mono">{updated}</span> · Early access · India</p>
      </header>
      <div className="mt-8 max-w-[70ch] space-y-5 break-words text-base leading-relaxed text-paper-dim [&_h2]:mt-10 [&_h2]:border-t [&_h2]:border-line [&_h2]:pt-5 [&_h2]:text-2xl [&_h2]:leading-tight [&_h2]:text-paper [&_strong]:text-paper [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_a:not([class*=bg-])]:underline [&_a]:underline-offset-4">
        {children}
      </div>
      <nav aria-label="Related pages" className="mt-10 flex flex-wrap gap-x-5 border-t border-line pt-4 text-paper-dim">
        {legalLinks.map(([href, label]) => (
          <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:text-primary">{label}</Link>
        ))}
      </nav>
    </article>
  );
}
