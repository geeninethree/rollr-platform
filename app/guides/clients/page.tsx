import Link from "next/link";
import { LegalShell } from "@/components/legal/legal-shell";
import { Button } from "@/components/ui/button";
import { cityNames } from "@/lib/cities";

export const metadata = {
  title: "Client guide",
  description:
    `How to find and hire photographers and editors in ${cityNames} on ROLLR.`,
};

export default function ClientGuidePage() {
  return (
    <LegalShell section="Guides" title="Client guide" updated="11 August 2026">
      <p>
        You&apos;re hiring. ROLLR lists photographers, videographers, and editors
        in {cityNames}. Browse profiles and send an enquiry. If they accept, they&apos;ll message you on WhatsApp.{" "}
        <strong>0% commission</strong> on the booking.
      </p>

      <h2>1. Find someone</h2>
      <ul>
        <li>
          Browse{" "}
          <Link href="/" className="text-primary">
            Photographers
          </Link>{" "}
          or{" "}
          <Link href="/editors" className="text-primary">
            Editors
          </Link>
        </li>
        <li>Filter by neighbourhood, category, or search</li>
        <li>
          Open a profile to see their work, where they take jobs and their starting prices
        </li>
      </ul>

      <h2>2. Send an enquiry</h2>
      <ul>
        <li>
          On their profile, tap <strong>Send enquiry</strong>
        </li>
        <li>
          Tell them what you need: your name, WhatsApp, date, area, budget, and
          a short note
        </li>
        <li>
          You can save your details on this device for your next enquiry
        </li>
        <li>
          You&apos;re not hunting public phone numbers — you leave a clear
          request and they reply if it&apos;s a fit
        </li>
      </ul>

      <h2>3. Wait for their reply on WhatsApp</h2>
      <ul>
        <li>
          If they take the job, <strong>they message you</strong> on WhatsApp at the number you shared
        </li>
        <li>
          They see your enquiry in their ROLLR inbox and may also get an email
        </li>
        <li>
          Signed in? Track what you sent under{" "}
          <Link href="/my-briefs" className="text-primary">
            My enquiries
          </Link>
        </li>
        <li>Agree on the work, timing and payment directly with them</li>
        <li>
          They may share a quote, booking confirmation or invoice through ROLLR. You pay them directly
        </li>
        <li>ROLLR takes 0% commission</li>
      </ul>

      <h2>4. Or post an open job</h2>
      <ul>
        <li>
          Prefer many people to apply? Use the{" "}
          <Link href="/job-board" className="text-primary">
            Job board
          </Link>
        </li>
        <li>
          Sign up for free and post one job at a time. Freelancers can apply and message you on WhatsApp if you accept
        </li>
        <li>
          Agencies posting lots of open roles can join the recruiter waitlist
          on the same page (multi-job plan later)
        </li>
      </ul>

      <h2>Tips</h2>
      <ul>
        <li>Be specific on date, location, and budget — better replies</li>
        <li>Check their work and starting prices before you send an enquiry</li>
        <li>
          Agree with your freelancer on how to pay, such as UPI, bank transfer or cash
        </li>
        <li>
          On your phone?{" "}
          <Link href="/install" className="text-primary">
            Add ROLLR to your home screen
          </Link>{" "}
          (iPhone Safari / Android Chrome) for one-tap access
        </li>
      </ul>

      <div className="not-prose mt-6 flex flex-wrap gap-2">
        <Button asChild className="font-semibold">
          <Link href="/">Find a photographer</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/editors">Find an editor</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/job-board">Job board</Link>
        </Button>
      </div>
    </LegalShell>
  );
}
