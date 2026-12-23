import { TRIAL_DAYS } from "@/lib/plans";
import { publicPageMetadata } from "@/lib/public-metadata";
import { siteOrigin } from "@/lib/site";
import { InviteMessage } from "./invite-message";

export const metadata = publicPageMetadata(
  "/invite",
  "Invite a friend",
  "Invite a photographer, videographer or editor to list their work on ROLLR.",
);

export default function InvitePage() {
  const message = `Zero commission on ROLLR. Keep 100% of what clients pay you. Your listing is free for ${TRIAL_DAYS} days. Get started in 2 minutes.

${siteOrigin()}/list`;

  return (
    <div className="editorial-shell">
      <section className="editorial-spread grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <h1 className="profile-title">Invite a friend</h1>
          <p className="mt-4 max-w-[40ch] text-muted-foreground">
            Know a photographer, videographer or editor? Send them this invite to list their work on ROLLR.
          </p>
        </div>
        <div className="lg:col-span-7">
          <InviteMessage message={message} />
        </div>
      </section>
    </div>
  );
}
