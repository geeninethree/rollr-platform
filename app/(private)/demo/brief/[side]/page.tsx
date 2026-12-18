import Link from "next/link";
import { notFound } from "next/navigation";
import { BriefThread } from "@/components/inquiry/brief-thread";
import type { BriefThread as Thread } from "@/lib/brief-thread";
import { DEMO_DATA } from "@/lib/demo";

export const metadata = { title: "Sample brief" };

const sample: Thread = {
  brief: {
    id: "sample",
    creator_id: "c2",
    creator_name: "Priya Shah",
    client_name: "Aditi Mehta",
    brief_type: "shoot",
    event_date: "2027-01-16",
    location: "Bandra",
    category: "Concert",
    message: "We’re putting on a small live show and need photos of the band and the crowd.",
    status: "pending",
    created_at: "2027-01-08T11:00:00Z",
    updated_at: "2027-01-08T11:20:00Z",
  },
  messages: [
    { id: "1", sender: "creator", body: "What time does the band go on?", created_at: "2027-01-08T11:15:00Z" },
    { id: "2", sender: "client", body: "At 8 pm. Could you come half an hour early for a few photos backstage?", created_at: "2027-01-08T11:20:00Z" },
  ],
};

export default async function SampleBriefPage({ params }: { params: Promise<{ side: string }> }) {
  const { side } = await params;
  if (!DEMO_DATA || (side !== "client" && side !== "creator")) notFound();

  return (
    <div className="page-shell max-w-2xl space-y-4 py-8">
      <Link href={side === "client" ? "/demo/brief/creator" : "/demo/brief/client"}
        className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">
        {side === "client" ? "See creator view" : "See client view"}
      </Link>
      <h1 className="display-xl text-4xl">Sample brief</h1>
      <BriefThread key={side} id={sample.brief.id} side={side} sample={sample} />
    </div>
  );
}
