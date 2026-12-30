"use client";

import { useState } from "react";
import Link from "next/link";
import { ListingPlanOptions } from "@/components/discover/listing-plan-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BUSINESS_KIT_TOOLS } from "@/lib/business-kit";
import { CITIES } from "@/lib/cities";
import { FEATURE_FLAGS, LAUNCH_FREE, PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import { cn } from "@/lib/utils";

const offer = [
  ["A portfolio clients can browse", "Show your work, service areas and starting package price. List photography, film, editing or a combination on the same profile."],
  ["Enquiries with a date, budget and event details", "Get unlimited enquiries and choose which jobs to take. Your WhatsApp number stays private. You can message the client on WhatsApp only after you accept."],
  ["Keep the full payment", "Send invoices directly to clients and keep what they pay. You can use ROLLR’s free tools."],
];

export default function ListProfilePage() {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"shoot" | "edit" | "both">("both");
  const [category, setCategory] = useState("Wedding");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setFormError(null);
    setSubmitting(true);
    try {
      const { getSupabaseBrowserClient } = await import(
        "@/lib/supabase/client"
      );
      const { submitWaitlist } = await import("@/lib/waitlist");
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setFormError(
          "We’re having trouble connecting. Please try again in a moment."
        );
        return;
      }
      const result = await submitWaitlist(supabase, {
        full_name: name,
        email,
        phone,
        role,
        primary_category: category,
      });
      if (!result.ok) {
        setFormError(result.error || "Could not save. Try again.");
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="editorial-shell">
      <section className="editorial-spread grid gap-8 border-b border-line lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="editorial-meta text-primary">For freelancers · {CITIES.map((city) => city.name).join(" & ")}</p>
          <h1 className="profile-title mt-4">List your work.<br />Keep 100% of the job.</h1>
          <p className="mt-5 max-w-[50ch] text-muted-foreground">Get started in 2 minutes. Add your details and verify your WhatsApp number so you can take enquiries.</p>
        </div>
        <div className="border-t border-line pt-5 lg:col-span-4">
          <p className="text-xl font-bold text-primary">{PLAN_COPY.promise}</p>
          <p className="mt-3 max-w-[45ch] text-muted-foreground">{PLAN_COPY.listing}</p>
          <ListingPlanOptions className="mt-4" />
          {!LAUNCH_FREE && <p className="mt-3 text-sm text-paper-dim">{PLAN_COPY.onlinePayment}</p>}
          <Link href="/start" className="editorial-action mt-5 bg-primary text-primary-foreground">Start listing</Link>
          <Link href="/invite" className="mt-3 flex min-h-11 w-fit items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-primary">Invite a friend</Link>
        </div>
      </section>

      <section id="included" className="editorial-spread grid gap-6 border-b border-line lg:grid-cols-[4fr_8fr]">
        <h2 className="editorial-title">What you get</h2>
        <dl className="divide-y divide-line border-y border-line">
          {offer.map(([title, detail]) => (
            <div key={title} className="grid gap-2 py-5 sm:grid-cols-[1fr_1.6fr] sm:gap-6">
              <dt className="text-lg font-bold">{title}</dt>
              <dd className="max-w-[65ch] text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="business-kit" className="editorial-spread grid gap-6 border-b border-line lg:grid-cols-[4fr_8fr]">
        <div>
          <h2 className="editorial-title">Free tools</h2>
          <p className="mt-4 max-w-[40ch] text-muted-foreground">Quote, confirm, invoice and deliver the job in one place. You collect payment directly.</p>
          <div className="mt-4 flex flex-wrap gap-x-4">
            <Link href="/tools" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">See the tools</Link>
            <Link href="/signup?role=creator&next=/tools" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary">Sign up to use them</Link>
          </div>
        </div>
        <dl className="divide-y divide-line border-y border-line">
          {BUSINESS_KIT_TOOLS.filter((tool) => tool.href !== "/inbox").map((tool) => (
            <div key={tool.href} className="grid gap-2 py-4 sm:grid-cols-[1fr_1.6fr] sm:gap-6">
              <dt className="font-bold">{tool.title}</dt>
              <dd className="text-muted-foreground">{tool.pitch}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="editorial-spread grid gap-8 border-b border-line lg:grid-cols-[4fr_8fr]">
        <h2 className="editorial-title">Before you publish</h2>
        <div className="max-w-[60ch]">
          <p className="text-muted-foreground">Keep your work samples, service areas, starting package price and Instagram profile or website ready. You’ll need your phone to verify WhatsApp.</p>
          <p className="mt-4 text-muted-foreground">ROLLR reviews listings and checks that the portfolio shows your own work.</p>
          <div className="mt-3 flex flex-wrap gap-x-5">
            <Link href="/guides/creators" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Guide to listing your work</Link>
            <Link href="/studio" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary">Open portfolio builder</Link>
          </div>
        </div>
      </section>

      <section className="editorial-spread grid gap-6 border-b border-line lg:grid-cols-[4fr_8fr]" aria-labelledby="listing-faq-title">
        <h2 id="listing-faq-title" className="editorial-title">Listing FAQ</h2>
        <div className="divide-y divide-line border-y border-line">
          {LAUNCH_FREE ? (
            <details className="py-4">
              <summary className="cursor-pointer font-bold">Is there a fee to list my work?</summary>
              <p className="mt-2 text-paper-dim">{PLAN_COPY.listing}</p>
            </details>
          ) : (
            <>
              <details className="py-4">
                <summary className="cursor-pointer font-bold">When does my free trial start?</summary>
                <p className="mt-2 text-paper-dim">It starts when your listing first goes live. {PLAN_COPY.short} {PLAN_COPY.early}</p>
              </details>
              <details className="py-4">
                <summary className="cursor-pointer font-bold">What does membership cost after the trial?</summary>
                <p className="mt-2 text-paper-dim">Choose <span className="font-mono">{PLAN_COPY.prices}</span>. {PLAN_COPY.yearlySaving} with the yearly plan. {PLAN_COPY.onlinePayment}</p>
              </details>
            </>
          )}
          <details className="py-4">
            <summary className="cursor-pointer font-bold">Does ROLLR take a cut of my jobs?</summary>
            <p className="mt-2 text-paper-dim">Clients pay you directly and you keep the full amount. {PLAN_COPY.promise}</p>
          </details>
        </div>
      </section>

      {!LAUNCH_FREE && FEATURE_FLAGS.recruiterPlan && (
        <section id="recruiter" className="editorial-spread grid gap-6 border-b border-line lg:grid-cols-[4fr_8fr]">
          <h2 className="editorial-title">Hiring for an agency?</h2>
          <div>
            <p className="max-w-[55ch] text-muted-foreground">The recruiter plan covers multiple open jobs at ₹399/mo. Listings for freelancers are {TRIAL_DAYS} days free, then {PLAN_COPY.prices}.</p>
            <div className="mt-3 flex flex-wrap gap-x-5">
              <Link href="/job-board#recruiter" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Join recruiter waitlist</Link>
              <Link href="/signup?role=recruiter&next=/job-board" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary">Sign up as recruiter</Link>
            </div>
          </div>
        </section>
      )}

      <section id="join" className="editorial-spread grid gap-8 lg:grid-cols-[4fr_8fr]">
        <div>
          <h2 className="editorial-title">Register interest</h2>
          <p className="mt-4 max-w-[40ch] text-muted-foreground">Leave your details and the ROLLR team can help you get started. There’s no charge today.</p>
        </div>
        <div className="max-w-[560px] rounded-xl border border-line bg-card p-5 sm:p-8">
          {submitted ? (
            <div role="status">
              <h3 className="text-2xl">You’re on the waitlist</h3>
              <p className="mt-3 text-muted-foreground">Thanks, {name.trim().split(" ")[0]}. We’ve saved your details for review.</p>
            </div>
          ) : (
            <form onSubmit={(e) => void onSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-muted-foreground">
              I am a…
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["shoot", "Photographer"],
                  ["edit", "Editor"],
                  ["both", "Both"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={role === value}
                          onClick={() => setRole(value)}
                  className={cn(
                    "min-h-11 rounded-full border px-3 text-sm font-medium transition-colors",
                    role === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="name"
              className="text-sm font-medium text-muted-foreground"
            >
              Full name
            </label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="min-h-12 bg-background text-base"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="text-sm font-medium text-muted-foreground"
            >
              Email
            </label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@studio.com"
              className="min-h-12 bg-background text-base"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="phone"
              className="text-sm font-medium text-muted-foreground"
            >
              WhatsApp
            </label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 …"
              className="min-h-12 bg-background text-base"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="category"
              className="text-sm font-medium text-muted-foreground"
            >
              Primary work
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="flex min-h-12 w-full rounded-md border border-input bg-background px-3 text-base"
            >
              {[
                "Wedding",
                "Nightclub",
                "Corporate",
                "Fashion",
                "Real Estate",
                "Concert",
                "Product",
                "Colour / post",
                "Reels editing",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          {formError && (
            <p
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {formError}
            </p>
          )}
          <Button
            type="submit"
            className="min-h-12 w-full font-semibold"
            disabled={submitting}
          >
            {submitting
              ? "Saving…"
              : "Register interest"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            No payment taken. By submitting you agree to our{" "}
            <Link href="/terms" className="text-primary hover:underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="text-primary hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </form>
          )}
        </div>
      </section>
    </div>
  );
}
