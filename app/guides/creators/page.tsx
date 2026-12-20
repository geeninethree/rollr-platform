import Link from "next/link";
import { PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import { LegalShell } from "@/components/legal/legal-shell";
import { Button } from "@/components/ui/button";
import { BUSINESS_KIT_BULLETS } from "@/lib/business-kit";

export const metadata = {
  title: "Guide to listing your work",
  description:
    "List your work as a photographer, videographer or editor on ROLLR. Get enquiries and use free tools for quotes and invoices.",
};

export default function CreatorGuidePage() {
  return (
    <LegalShell section="Guides" title="Guide to listing your work" updated="13 August 2026">
      <p>
        If you’re a photographer, videographer or editor, you can list your work, get enquiries and keep 100% of what clients pay you. Your listing is free for {TRIAL_DAYS} days from first publication, then costs <strong>{PLAN_COPY.monthly}</strong>.
        {" "}{PLAN_COPY.early} Online payments are coming later.
      </p>

      <h2>1. Join (pick a path)</h2>
      <p>
        <strong>Register interest</strong> (optional waitlist):{" "}
        <Link href="/list#join" className="text-primary">
          Pricing &amp; interest
        </Link>
        . We review signups in admin.
      </p>
      <p>
        <strong>Or sign up now</strong>
      </p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <Link href="/start" className="text-primary">
            List your work
          </Link>
        </li>
        <li>Confirm your email if we send you a link</li>
        <li>
          Open <strong>Portfolio</strong> (
          <Link href="/studio" className="text-primary">
            /studio
          </Link>
          )
        </li>
      </ol>

      <h2>2. Build your listing</h2>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          Add name, bio, areas, categories, package prices, avatar/cover, and
          work samples
        </li>
        <li>
          Pass the quality checklist → <strong>Submit for review</strong>
        </li>
        <li>
          When ROLLR publishes you, you appear on{" "}
          <Link href="/" className="text-primary">
            Photographers
          </Link>{" "}
          /{" "}
          <Link href="/editors" className="text-primary">
            Editors
          </Link>
        </li>
      </ol>

      <h2>3. Get enquiries from clients</h2>
      <ul>
        <li>Clients send an enquiry from your profile and share their WhatsApp number</li>
        <li>
          You get an email when Resend is configured — always check{" "}
          <Link href="/inbox" className="text-primary">
            Inbox
          </Link>{" "}
          when you’re signed in
        </li>
        <li>Accept → WhatsApp opens to the client</li>
        <li>
          Your phone number is never shown on your public profile — you choose
          when to reach out
        </li>
        <li>
          When we publish your listing, we email you (if notifications are on)
        </li>
      </ul>

      <h2>4. Job board (optional)</h2>
      <ul>
        <li>
          Find open jobs on the{" "}
          <Link href="/job-board" className="text-primary">
            Job board
          </Link>
        </li>
        <li>
          Sign in as a freelancer and apply for a job. If the client accepts, you can message them on WhatsApp
        </li>
      </ul>

      <h2>5. Free tools for your work</h2>
      <p>
        Once you sign in, you can use the{" "}
        <Link href="/tools" className="text-primary">
          Free tools
        </Link>{" "}
        (previewable before signup) so quote → book → invoice → deliver stays
        organised. <strong>You are always the seller</strong> — ROLLR does not
        collect payment or take a cut.
      </p>
      <ul>
        {BUSINESS_KIT_BULLETS.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p>
        Open an accepted enquiry in Inbox to go to{" "}
        <strong>Quote</strong>, <strong>Booking</strong>,{" "}
        <strong>Invoice</strong>, or <strong>Delivery</strong> with client
        details already filled in. Payment reminders open WhatsApp to the client with
        the invoice link.
      </p>
      <p>
        Preview without an account:{" "}
        <Link href="/tools" className="text-primary">
          /tools
        </Link>
        . See the listing plan:{" "}
        <Link href="/list#business-kit" className="text-primary">
          Free tools and pricing
        </Link>
        .
      </p>

      <h2>Share your profile</h2>
      <p>
        After you&apos;re published, copy your profile URL from Portfolio (share
        card): <code>/creators/&lt;id&gt;</code>
      </p>

      <h2>On your phone</h2>
      <p>
        Check your inbox and enquiries on your phone.{" "}
        <Link href="/install" className="text-primary">
          Add ROLLR to your home screen
        </Link>{" "}
        (iPhone: Safari → Share → Add to Home Screen; Android: Chrome → menu →
        Add to Home screen). No App Store app required.
      </p>

      <div className="not-prose mt-6 flex flex-wrap gap-2">
        <Button asChild className="font-semibold">
          <Link href="/start">
            List your work
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/tools">Preview free tools</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/list">Pricing &amp; waitlist</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/studio">Portfolio</Link>
        </Button>
      </div>
    </LegalShell>
  );
}
