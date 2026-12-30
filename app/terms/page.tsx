import { LAUNCH_FREE, PLAN_COPY, TRIAL_DAYS } from "@/lib/plans";
import { LegalShell } from "@/components/legal/legal-shell";

export const metadata = {
  title: "Terms of Service",
  description: "ROLLR terms of service for clients, photographers, videographers and editors.",
};

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" updated="9 August 2026">
      <p>
        Welcome to <strong>ROLLR</strong> (“we”, “us”, “platform”), a Mumbai
        directory connecting clients with photographers, videographers, and
        editors. By using rollr-platform on the web (including Vercel-hosted
        production), you agree to these Terms.
      </p>

      <h2>1. What ROLLR is (and is not)</h2>
      <ul>
        <li>
          ROLLR is a <strong>discovery and messaging facilitation</strong>{" "}
          service. We list photographers, videographers and editors and help clients send enquiries.
        </li>
        <li>
          We are <strong>not</strong> a party to any contract for photography, video, editing or bookings between the client and freelancer.
        </li>
        <li>
          Payment for creative work happens <strong>directly</strong> between the client and freelancer. ROLLR does not currently process payments for jobs.
        </li>

      </ul>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must provide accurate information when signing up.</li>
        <li>
          You are responsible for activity under your account and for keeping
          login credentials secure.
        </li>
        <li>
          Freelancers can only list services they can legally provide and show work they have the right to share.
        </li>
      </ul>

      <h2>3. Freelancer listings</h2>
      <ul>
        <li>
          {LAUNCH_FREE
            ? "Published listings appear in the directory and can receive new enquiries."
            : "Published listings appear in the directory during your trial, paid plan and two-day grace period. After that, direct links still open the portfolio and new enquiries are paused."} You can edit or hide your listing in Studio.
        </li>
        <li>
          We may remove listings that are spam, misleading, infringing,
          illegal, or harmful without notice.
        </li>
        <li>
          While ROLLR is in early access, you may be able to publish your own listing.
          We may ask to review listings before they go live in future.
        </li>
      </ul>

      <h2>4. Enquiries &amp; WhatsApp</h2>
      <ul>
        <li>
          Clients include their WhatsApp number when they send an enquiry. Freelancers’ numbers stay private.
        </li>
        <li>
          After accepting an enquiry, the freelancer can message the client on WhatsApp. They discuss the booking directly.
        </li>
        <li>
          Do not use ROLLR to spam, harass, or share others&apos; contact details
          without consent.
        </li>
      </ul>

      <h2>5. Fees</h2>
      {LAUNCH_FREE ? <p>{PLAN_COPY.listing} {PLAN_COPY.promise}</p> : <ul>
        <li>
          Your first {TRIAL_DAYS} days are free from the day your listing goes live. No card needed. {PLAN_COPY.early}
          Membership then costs <strong>{PLAN_COPY.prices}</strong>.
          ROLLR takes <strong>0% commission</strong> on jobs.
        </li>
        <li>
          Waitlist registration does not create a paid subscription or charge a
          card.
        </li>
        <li>See our Refund Policy for subscription rules once payments ship.</li>
      </ul>}

      <h2>6. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>Upload illegal, infringing, or explicit content without consent</li>
        <li>Scrape the directory or reverse-engineer the service for abuse</li>
        <li>Impersonate others or misrepresent rates/availability</li>
      </ul>

      <h2>7. Disclaimers</h2>
      <p>
        The platform is provided <strong>“as is”</strong> during the early release. We do not guarantee that the site will always be available, how many enquiries you’ll get or the quality of a freelancer’s work. Clients and freelancers handle disputes about the work directly.
      </p>

      <h2>8. Limitation of liability</h2>
      <p>
        To the maximum extent permitted by Indian law, ROLLR and its operators
        are not liable for indirect or consequential damages arising from use of
        the platform or from off-platform bookings. Aggregate liability for
        platform fees paid in the prior 3 months is limited to those fees.
      </p>

      <h2>9. Changes</h2>
      <p>
        We may update these Terms. Continued use after changes constitutes
        acceptance. Material changes may be noted on this page with a new “Last
        updated” date.
      </p>

      <h2>10. Contact</h2>
      <p>
        Questions: use the contact method listed on the live site or the email
        you used to contact the ROLLR team during early access.
      </p>
    </LegalShell>
  );
}
