import Link from "next/link";
import { BriefThread } from "@/components/inquiry/brief-thread";

export const metadata = { title: "Your brief" };

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="page-shell max-w-2xl space-y-4 py-8">
      <Link href="/my-briefs" className="inline-flex min-h-11 items-center text-sm text-primary hover:underline">
        Back to My briefs
      </Link>
      <h1 className="display-xl text-4xl">Your brief</h1>
      <BriefThread id={id} side="client" />
    </div>
  );
}
