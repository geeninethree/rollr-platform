import Link from "next/link";

export default function ReviewInvitationPage() {
  return (
    <div className="page-shell max-w-lg space-y-4 py-12">
      <h1 className="display-xl text-4xl">Review your booking</h1>
      <p className="text-paper-dim">Open your enquiry and confirm the booking took place. You can then leave a review there.</p>
      <Link href="/my-briefs" className="inline-flex min-h-12 items-center rounded-sm bg-primary px-4 font-semibold text-primary-foreground">
        Open my enquiries
      </Link>
    </div>
  );
}
