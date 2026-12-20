"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BUSINESS_KIT_TOOLS } from "@/lib/business-kit";
import { PLAN_COPY } from "@/lib/plans";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const workflow = [
  ["Enquiry", "The client sends a request. Accept it in Inbox."],
  ["Quote or book", "Send an estimate or confirm the date with a deposit."],
  ["Invoice", "Send the bill and follow up on WhatsApp."],
  ["Deliver", "Share the finished work and a delivery note."],
] as const;

export default function ToolsPage() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setSignedIn(false);
      return;
    }
    void supabase.auth.getUser().then(({ data }) => {
      setSignedIn(Boolean(data.user));
    });
  }, []);

  const unlocked = signedIn === true;
  const showSignup = signedIn === false;

  return (
    <div className="editorial-shell">
      <header className="editorial-spread grid gap-8 border-b border-line lg:grid-cols-[7fr_5fr] lg:items-end">
        <div>
          <p className="editorial-meta mb-3 uppercase text-primary">For freelancers</p>
          <h1 className="editorial-title">Free tools</h1>
        </div>
        <div className="space-y-5">
          <p className="max-w-[44ch] text-lg leading-relaxed text-paper">
            Make quotes, booking notes and invoices, and share your work with clients. You get paid directly
            and keep the full amount.
          </p>
          {showSignup && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Button asChild>
                <Link href="/signup?role=creator&next=/tools">Sign up free</Link>
              </Button>
              <Link href="/login?next=/tools" className="inline-flex min-h-11 items-center text-paper-dim underline underline-offset-4 hover:text-primary">
                Already have an account? Sign in
              </Link>
            </div>
          )}
        </div>
      </header>

      {showSignup && (
        <aside className="grid gap-2 border-b border-line bg-card px-5 py-5 sm:grid-cols-[1fr_2fr] sm:px-8">
          <p className="font-semibold">Preview the tools here. Sign up to use them.</p>
          <div>
            <p className="text-paper-dim">{PLAN_COPY.long}</p>
            <Link href="/list" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">
              See pricing &amp; plan
            </Link>
          </div>
        </aside>
      )}

      <ol aria-label="Free tools" className="grid grid-cols-1 sm:grid-cols-2">
        {BUSINESS_KIT_TOOLS.map((tool, index) => {
          const href = unlocked
            ? tool.href
            : `/signup?role=creator&next=${encodeURIComponent(tool.href)}`;

          return (
            <li key={tool.href} className="min-w-0 border-b border-line sm:even:border-l">
              <Link
                href={href}
                className="group grid h-full min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-3 py-6 transition-colors hover:bg-card focus-visible:z-10 focus-visible:ring-inset sm:gap-5 sm:px-6 lg:px-8 lg:py-9"
              >
                <span aria-hidden className="editorial-meta pt-1 text-primary">{String(index + 1).padStart(2, "0")}</span>
                <div className="space-y-2">
                  <h2 className="text-2xl leading-none group-hover:text-primary sm:text-3xl">{tool.title}</h2>
                  <p className="font-semibold text-paper">{tool.desc}</p>
                  <p className="text-paper-dim">{tool.pitch}</p>
                  {showSignup && <p className="text-sm font-semibold text-primary">List your work</p>}
                </div>
                <ArrowUpRight aria-hidden className="size-5 text-primary" />
              </Link>
            </li>
          );
        })}
      </ol>

      <section className="editorial-spread grid gap-8 border-b border-line lg:grid-cols-[4fr_8fr]">
        <h2 className="editorial-title">How it fits the job</h2>
        <ol className="divide-y divide-line border-y border-line">
          {workflow.map(([title, description], index) => (
            <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 py-4 sm:grid-cols-[auto_1fr_2fr]">
              <span aria-hidden className="editorial-meta self-center text-primary">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="self-center text-xl leading-none">{title}</h3>
              <p className="col-start-2 text-paper-dim sm:col-start-auto">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <nav aria-label="Resources for freelancers" className="flex flex-wrap gap-x-6 py-6">
        <Link href="/list" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Listing plan</Link>
        <Link href="/guides/creators" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Guide to listing your work</Link>
        <Link href="/" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Browse directory</Link>
      </nav>
    </div>
  );
}
