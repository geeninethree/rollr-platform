import Link from "next/link";
import { BriefThread } from "@/components/inquiry/brief-thread";

export const metadata = { title: "Your brief" };

export default async function BriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="editorial-shell workspace max-w-4xl space-y-6 py-10 lg:py-16">
      <Link href="/my-briefs" className="inline-flex min-h-11 items-center text-base text-primary hover:underline">
        Back to My briefs
      </Link>
      <h1 className="editorial-title border-b border-line pb-5">Your brief</h1>
      <BriefThread id={id} side="client" />
    </div>
  );
}
