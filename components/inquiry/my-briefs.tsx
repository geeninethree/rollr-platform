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
      setError("Couldn’t load your briefs. Try again.");
    }
  }, []);

  useEffect(() => {
    void load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);

  return (
    <div className="page-shell max-w-2xl space-y-5 py-8 sm:py-12">
      <h1 className="display-xl text-4xl">My briefs</h1>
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
                    <p className="text-sm text-muted-foreground">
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
            <p className="text-sm text-muted-foreground">You haven’t sent a brief yet.</p>
            <Button asChild variant="outline" className="min-h-11"><Link href="/">Find a photographer</Link></Button>
          </div>
        )
      ) : !error && <p role="status" className="text-sm text-muted-foreground">Loading your briefs…</p>}
      {error && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">{error}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={() => void load()}>Try again</Button>
        </div>
      )}
    </div>
  );
}
