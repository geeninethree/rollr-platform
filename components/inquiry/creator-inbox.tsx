"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";
import { BriefStatus, BriefThread } from "@/components/inquiry/brief-thread";
import { ClientOnboarding } from "@/components/onboarding/client-onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { briefTypeLabel, formatDateIn } from "@/lib/format";
import { fetchMyInquiries, INQUIRIES_CHANGED } from "@/lib/inquiries";
import type { Inquiry } from "@/lib/types";
import { cn } from "@/lib/utils";

type Filter = "all" | Inquiry["status"];

export function CreatorInbox({ initialBrief, demo }: { initialBrief?: string; demo: boolean }) {
  const [items, setItems] = useState<Inquiry[]>();
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(initialBrief);
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState("");
  const [verify, setVerify] = useState(false);
  const [hasCreatorPhone, setHasCreatorPhone] = useState(false);
  const [phone, setPhone] = useState("");
  const [addingPhone, setAddingPhone] = useState<string>();
  const phoneId = useId();

  const refresh = useCallback(async () => {
    const result = await fetchMyInquiries();
    setVerify(demo && Boolean(result.needsVerification));
    if (result.error) {
      setError(result.error);
      if (result.needsVerification) setItems(undefined);
      return;
    }
    setError("");
    setHasCreatorPhone(result.hasCreatorPhone);
    setItems(result.items);
  }, [demo]);

  useEffect(() => {
    void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);

  async function changeStatus(id: string, status: "accepted" | "declined") {
    if (busy) return;
    if (status === "accepted" && !hasCreatorPhone && addingPhone !== id) {
      setAddingPhone(id);
      setPhone("");
      return;
    }
    setBusy(id);
    setError("");
    try {
      const response = await fetch(`/api/briefs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, phone: addingPhone === id ? phone : undefined }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setAddingPhone(undefined);
      setPhone("");
      setFilter("all");
      setOpen(id);
      await refresh();
      window.dispatchEvent(new Event(INQUIRIES_CHANGED));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t update this enquiry. Try again.");
    } finally {
      setBusy(undefined);
    }
  }

  const filters: Filter[] = ["all", "pending", "accepted", "declined", "expired"];
  const visible = items?.filter((brief) => filter === "all" || brief.status === filter);
  return (
    <div className="editorial-shell workspace max-w-5xl space-y-6 py-10 lg:py-16">
      <h1 className="editorial-title border-b border-line pb-5">Enquiry inbox</h1>
      {demo && <p className="text-base text-muted-foreground">Sample inbox for enquiries sent from your verified number.</p>}
      {verify ? <ClientOnboarding onVerified={refresh} /> : (
        <>
          {error && <p role="alert" className="text-base text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2" aria-label="Filter enquiries">
            {filters.map((value) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
                className={cn("min-h-11 rounded-sm border border-line px-3 text-base capitalize", filter === value && "border-primary bg-primary text-primary-foreground")}>
                {value}
              </button>
            ))}
            <Button type="button" className="min-h-11" variant="ghost" onClick={() => void refresh()}>Refresh</Button>
          </div>
          {visible ? visible.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {visible.map((brief) => (
                <li key={brief.id} className="space-y-3 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-0 break-words font-semibold">{brief.client_name} · {brief.creator_name}</h2>
                    <BriefStatus status={brief.status} />
                  </div>
                  <p className="text-base text-muted-foreground">
                    {[briefTypeLabel(brief.brief_type), brief.category, brief.location].filter(Boolean).join(" · ")}
                    {brief.event_date && <span className="font-mono"> · {formatDateIn(brief.event_date)}</span>}
                    {brief.budget && <span className="font-mono"> · {brief.budget}</span>}
                  </p>
                  <p className="whitespace-pre-wrap text-base [overflow-wrap:anywhere]">{brief.message}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" className="min-h-11"
                      aria-expanded={open === brief.id} aria-controls={`thread-${brief.id}`}
                      onClick={() => setOpen(open === brief.id ? undefined : brief.id)}>
                      {open === brief.id ? "Hide thread" : "View thread"}
                    </Button>
                    {brief.status === "pending" && (
                      <>
                        <Button type="button" className="min-h-11" disabled={Boolean(busy) || addingPhone === brief.id}
                          onClick={() => void changeStatus(brief.id, "accepted")}>Accept</Button>
                        <Button type="button" variant="outline" className="min-h-11" disabled={Boolean(busy)}
                          onClick={() => void changeStatus(brief.id, "declined")}>Decline</Button>
                      </>
                    )}
                    {brief.status === "accepted" && !demo && (
                      <>
                        {["Invoice", "Quote", "Booking", "Delivery"].map((label) => (
                          <Button key={label} asChild variant="ghost" className="min-h-11">
                            <Link href={`/${label.toLowerCase()}${label === "Delivery" ? "" : "s"}?inquiry=${brief.id}`}>{label}</Link>
                          </Button>
                        ))}
                      </>
                    )}
                  </div>
                  {addingPhone === brief.id && brief.status === "pending" && (
                    <form className="space-y-2" onSubmit={(event) => {
                      event.preventDefault();
                      void changeStatus(brief.id, "accepted");
                    }}>
                      <label htmlFor={phoneId} className="text-base font-medium">Your WhatsApp number</label>
                      <Input id={phoneId} type="tel" autoComplete="tel" required maxLength={32}
                        className="min-h-11 max-w-xs" value={phone} onChange={(event) => setPhone(event.target.value)} />
                      <p className="text-base text-muted-foreground">Your number stays private on ROLLR. Once you accept, you can message the client on WhatsApp.</p>
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" className="min-h-11" disabled={Boolean(busy)}>Save and accept</Button>
                        <Button type="button" variant="outline" className="min-h-11" disabled={Boolean(busy)}
                          onClick={() => setAddingPhone(undefined)}>Cancel</Button>
                      </div>
                    </form>
                  )}
                  <div id={`thread-${brief.id}`} hidden={open !== brief.id}>
                    {open === brief.id && <BriefThread key={`${brief.id}-${brief.status}`} id={brief.id} side="creator" />}
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-base text-muted-foreground">No enquiries here yet.</p>
          : !error && <p role="status" className="text-base text-muted-foreground">Loading enquiries…</p>}
        </>
      )}
    </div>
  );
}
