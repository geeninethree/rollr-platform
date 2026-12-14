import { redirect } from "next/navigation";
import { CreatorInbox } from "@/components/inquiry/creator-inbox";
import { getSessionUser } from "@/lib/auth";
import { DEMO_DATA } from "@/lib/demo";
import { getServiceSupabase } from "@/lib/server-supabase";

export const metadata = {
  title: "Brief inbox",
  description:
    "Creator inbox: accept client briefs and open WhatsApp to the client.",
};

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ brief?: string }> }) {
  const demo = DEMO_DATA && !getServiceSupabase();
  const user = await getSessionUser();
  if (!user && !demo) {
    redirect("/login?next=/inbox");
  }
  const { brief } = await searchParams;

  return (
    <div className="bg-grid-fade">
      <CreatorInbox initialBrief={brief} demo={demo} />
    </div>
  );
}
