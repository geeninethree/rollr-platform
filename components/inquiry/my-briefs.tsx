"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BriefStatus } from "@/components/inquiry/brief-thread";
import { ClientOnboarding } from "@/components/onboarding/client-onboarding";
import { Button } from "@/components/ui/button";
import type { BriefSummary } from "@/lib/brief-thread";
import { briefTypeLabel, formatDateIn } from "@/lib/format";

export function MyBriefs() {
  const [briefs, setBriefs] = useState<BriefSummary[]>();
  const [verify, setVerify] = useState(false);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/briefs", { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401) {
        setBriefs(undefined);
        setVerify(true);
        return;
      }
      if (!response.ok) throw new Error(result.error);
      setVerify(false);
      setDemo(result.demo === true);
      setBriefs(result.briefs);
    } catch {
      setError("Couldn’t load your enquiries. Try again.");
    }
  }, []);

  useEffect(() => {
    void load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  return (
    <div className="editorial-shell workspace max-w-4xl space-y-6 py-10 lg:py-16">
      <h1 className="editorial-title border-b border-line pb-5">My enquiries</h1>
      {demo && <Button asChild variant="outline" className="min-h-11"><Link href="/inbox">Open demo inbox</Link></Button>}
      {verify ? <ClientOnboarding onVerified={load} /> : briefs ? (
        briefs.length ? (
          <ul className="divide-y divide-line border-y border-line">
            {briefs.map((brief) => (
              <li key={brief.id}>
                <Link href={`/my-briefs/${brief.id}`}
                  className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:text-primary">
                  <div className="min-w-0 break-words">
                    <p className="font-semibold">{brief.creator_name}</p>
                    <p className="text-base text-muted-foreground">
                      {briefTypeLabel(brief.brief_type)}
                      <span className="font-mono"> · {formatDateIn(brief.created_at)}</span>
                    </p>
                  </div>
                  <BriefStatus status={brief.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-2">
            <p className="text-base text-muted-foreground">You haven’t sent an enquiry yet.</p>
            <Button asChild variant="outline" className="min-h-11"><Link href="/">Find a photographer</Link></Button>
          </div>
        )
      ) : !error && <p role="status" className="text-base text-muted-foreground">Loading your enquiries…</p>}
      {error && (
        <div className="space-y-2">
          <p role="alert" className="text-base text-destructive">{error}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={() => void load()}>Try again</Button>
        </div>
      )}
    </div>
  );
}
