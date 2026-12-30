import { LAUNCH_FREE, PLAN_COPY } from "@/lib/plans";
import { LegalShell } from "@/components/legal/legal-shell";

export const metadata = {
  title: "Refund & billing policy",
  description: LAUNCH_FREE ? PLAN_COPY.listing : "ROLLR subscription refund and no-refund policy.",
};

export default function RefundsPage() {
  return (
    <LegalShell title="Refund & billing policy" updated="9 August 2026">
      {LAUNCH_FREE ? <p>{PLAN_COPY.listing} {PLAN_COPY.promise}</p> : <>
      <p>
        This policy covers <strong>platform listing fees</strong> ({PLAN_COPY.prices} after the free trial). It does <strong>not</strong> cover money clients pay freelancers for photography, video or editing. Those contracts are between the client and freelancer.
      </p>

      <h2>1. Before billing starts</h2>
      <ul>
        <li>
          While payment systems are not live, <strong>no charges</strong> are
          taken for waitlist or signup.
        </li>
        <li>Registering interest creates no payment obligation.</li>
      </ul>

      <h2>2. When billing is live</h2>
      <ul>
        <li>
          Listing memberships renew monthly or yearly, depending on the plan you choose.
          Your price will be shown at checkout.
        </li>
        <li>
          You may cancel anytime to stop future renewals. Access continues until
          the end of the paid period unless we state otherwise at checkout.
        </li>
      </ul>

      <h2>3. No refunds (default)</h2>
      <ul>
        <li>
          <strong>No refunds</strong> for part of a paid period, unused leads, or
          change of mind after a successful charge.
        </li>
        <li>
          Getting fewer enquiries than expected is outside this refund policy. ROLLR does not guarantee a minimum number of enquiries.
        </li>
        <li>
          Exception: if we double-charge or charge after a confirmed
          cancellation due to our error, we will refund the erroneous amount.
        </li>
      </ul>

      <h2>4. Chargebacks</h2>
      <p>
        Contact us before filing a chargeback so we can resolve billing issues.
        Fraudulent chargebacks may result in account suspension.
      </p>

      </>}

      <h2>Job payments</h2>
      <p>
        ROLLR does not hold money for bookings. The client and freelancer arrange refunds for the work directly.
      </p>
    </LegalShell>
  );
}
