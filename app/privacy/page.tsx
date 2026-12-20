import { LegalShell } from "@/components/legal/legal-shell";

export const metadata = {
  title: "Privacy Policy",
  description: "How ROLLR collects and uses personal data.",
};

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="9 August 2026">
      <p>
        This policy explains what data ROLLR collects and how we use it. Freelancers’ phone numbers stay private. We share the client’s WhatsApp number with the freelancer only after they accept the enquiry.
      </p>

      <h2>1. Data we collect</h2>
      <ul>
        <li>
          <strong>Account data:</strong> name, email, account type (client, freelancer or recruiter), optional phone number and profile photo.
        </li>
        <li>
          <strong>Freelancer listing:</strong> bio, areas, categories, package
          prices, portfolio images/links, cover, listing status.
        </li>
        <li>
          <strong>Waitlist:</strong> name, email, WhatsApp, role, category when
          you register interest.
        </li>
        <li>
          <strong>Enquiries:</strong> client name, WhatsApp, email,
          event details, message, status.
        </li>
        <li>
          <strong>Technical:</strong> basic logs and auth sessions via Supabase
          / Vercel (IP, user agent as processed by those providers).
        </li>
      </ul>

      <h2>2. How we use data</h2>
      <ul>
        <li>Run the directory and show freelancers’ work</li>
        <li>Send enquiries to the right freelancer and share the client’s WhatsApp number after acceptance</li>
        <li>Review waitlist signups and contact interested freelancers</li>
        <li>Improve product reliability and prevent abuse</li>
      </ul>

      <h2>3. Sharing</h2>
      <ul>
        <li>
          <strong>Public:</strong> published profiles (name, work, rates and service areas) are visible to anyone on the site.
        </li>
        <li>
          <strong>Freelancers:</strong> get the event details and can message the client on WhatsApp after accepting. ROLLR keeps the freelancer’s number private.
        </li>
        <li>
          <strong>Processors:</strong> Supabase (database/auth/storage), Vercel
          (hosting). Their policies apply to infrastructure processing.
        </li>
        <li>We do not sell personal data.</li>
      </ul>

      <h2>4. Retention</h2>
      <p>
        We keep account and listing data while your account is active. Waitlist
        and inquiry data are retained for operations and dispute context, then
        may be deleted or anonymised on request where feasible.
      </p>

      <h2>5. Security</h2>
      <p>
        We use industry-standard providers and access controls (including RLS on
        Supabase). No method is 100% secure; report issues promptly.
      </p>

      <h2>6. Your choices</h2>
      <ul>
        <li>Update profile/portfolio when signed in</li>
        <li>Request deletion of your account/data by contacting us</li>
        <li>Decline cookies where the browser allows (essential auth may still run)</li>
      </ul>

      <h2>7. Children</h2>
      <p>
        ROLLR is not directed at children under 18. Do not create an account if
        you are under 18.
      </p>

      <h2>8. Contact</h2>
      <p>
        To make a privacy request, use the contact details you used to join ROLLR.
      </p>
    </LegalShell>
  );
}
