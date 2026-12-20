"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ClientOnboarding } from "@/components/onboarding/client-onboarding";
import { Button } from "@/components/ui/button";
import { maskContact } from "@/lib/brief-contact";
import { CONTACT_HINT, MESSAGE_MAX_LENGTH, type BriefSide, type BriefThread as Thread } from "@/lib/brief-thread";
import { briefTypeLabel, formatDateIn } from "@/lib/format";

export function BriefStatus({ status }: { status: Thread["brief"]["status"] }) {
  return <span className="font-mono text-base capitalize text-muted-foreground">{status}</span>;
}

export function BriefThread({ id, side, sample }: { id: string; side: BriefSide; sample?: Thread }) {
  const [thread, setThread] = useState<Thread | undefined>(sample);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState("5");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const refreshed = useRef(0);
  const inputId = useId();
  const endpoint = `/api/briefs/${encodeURIComponent(id)}?as=${side}`;

  const load = useCallback(async (signal?: AbortSignal) => {
    const request = ++refreshed.current;
    try {
      const response = await fetch(endpoint, { signal, cache: "no-store" });
      const data = await response.json();
      if (signal?.aborted || request !== refreshed.current) return;
      if (response.status === 401 && side === "client") {
        setThread(undefined);
        setNeedsVerification(true);
        return;
      }
      setNeedsVerification(false);
      if (!response.ok) {
        if (response.status < 500) setThread(undefined);
        setError(data.error);
        return;
      }
      setError("");
      setThread(data);
    } catch {
      if (!signal?.aborted && request === refreshed.current) setError("Couldn’t load this enquiry. Try again.");
    }
  }, [endpoint, side]);

  const pending = thread?.brief.status === "pending";
  useEffect(() => { if (!sample) void load(); }, [load, sample]);
  useEffect(() => {
    if (sample || !pending) return;
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState === "visible") void load(controller.signal);
    };
    const timer = window.setInterval(refresh, 8000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load, pending, sample]);

  const afterVerification = useCallback(() => { void load(); }, [load]);

  async function saveReview(action: "confirm_booking" | "review") {
    setReviewBusy(true);
    setReviewError("");
    try {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, rating: Number(rating), body: reviewBody }),
      });
      if (response.status === 401) {
        await load();
        return;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      await load();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Couldn’t save your response. Try again.");
    } finally {
      setReviewBusy(false);
    }
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !body.trim()) return;
    if (sample && thread) {
      const message = { id: crypto.randomUUID(), sender: side, body: maskContact(body.trim()), created_at: new Date().toISOString() };
      setThread({ ...thread, messages: [...thread.messages, message] });
      setBody("");
      return;
    }
    setBusy(true);
    setSendError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (response.status === 401 || response.status === 409) {
        await load();
        return;
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setBody("");
      await load();
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Couldn’t send your message. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (needsVerification) return <ClientOnboarding onVerified={afterVerification} />;
  if (!thread) return error ? (
    <div className="space-y-2">
      <p role="alert" className="text-base text-muted-foreground">{error}</p>
      <Button type="button" variant="outline" className="min-h-11" onClick={() => void load()}>Try again</Button>
    </div>
  ) : <p role="status" className="text-base text-muted-foreground">Loading enquiry…</p>;

  const { brief, messages } = thread;
  const whatsappUrl = side === "creator" && brief.status === "accepted" ? thread.creatorWhatsAppUrl : undefined;
  return (
    <section aria-label="Enquiry conversation" className="min-w-0 space-y-4">
      {(side === "client" || sample) && (
        <header className="space-y-2">
          <h2 className="break-words text-xl font-semibold">{side === "client" ? brief.creator_name : brief.client_name}</h2>
          <p className="text-base text-muted-foreground">
            {[briefTypeLabel(brief.brief_type), brief.category, brief.location].filter(Boolean).join(" · ")}
            {brief.event_date && <span className="font-mono"> · {formatDateIn(brief.event_date)}</span>}
            {brief.budget && <span className="font-mono"> · {brief.budget}</span>}
          </p>
          <BriefStatus status={brief.status} />
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{brief.message}</p>
          {side === "client" && (
            <Link href={`/creators/${encodeURIComponent(brief.creator_id)}`}
              className="inline-flex min-h-11 items-center text-base text-primary hover:underline">View profile</Link>
          )}
        </header>
      )}
      {whatsappUrl && (
        <Button asChild className="min-h-11 bg-whatsapp text-ink hover:bg-whatsapp/90">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">Open WhatsApp</a>
        </Button>
      )}
      {side === "client" && brief.status === "accepted" && (
        <p role="status" className="text-base text-paper">Enquiry accepted. They’ll message you on WhatsApp. Their number stays private.</p>
      )}
      {side === "creator" && brief.status === "accepted" && !whatsappUrl && (
        <p className="text-base text-muted-foreground">WhatsApp is unavailable for this enquiry.</p>
      )}
      {thread.review === "verify" && (
        <details className="border-t border-line py-3">
          <summary className="cursor-pointer text-base text-primary">Verify WhatsApp to review your booking</summary>
          <ClientOnboarding onVerified={afterVerification} />
        </details>
      )}
      {thread.review === "confirm" && (
        <div className="space-y-2 border-t border-line py-3">
          <p className="text-base text-paper-dim">Did this booking happen?</p>
          <Button type="button" variant="outline" className="min-h-11" disabled={reviewBusy}
            onClick={() => void saveReview("confirm_booking")}>Yes, confirm booking</Button>
        </div>
      )}
      {thread.review === "write" && (
        <form className="space-y-3 border-t border-line py-3" onSubmit={(event) => {
          event.preventDefault();
          void saveReview("review");
        }}>
          <label className="grid gap-1 text-base">
            Your rating
            <select value={rating} onChange={(event) => setRating(event.target.value)}
              className="min-h-11 max-w-40 rounded-sm border border-line bg-ink px-3 font-mono">
              {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} {value === 1 ? "star" : "stars"}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-base">
            Your review (optional)
            <textarea rows={3} maxLength={2000} value={reviewBody} onChange={(event) => setReviewBody(event.target.value)}
              className="rounded-sm border border-line bg-background px-3 py-2" />
          </label>
          <Button type="submit" className="min-h-11" disabled={reviewBusy}>Post review</Button>
        </form>
      )}
      {thread.review === "submitted" && <p role="status" className="text-base">Your review is posted.</p>}
      {reviewError && <p role="alert" className="text-base text-grease">{reviewError}</p>}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line">
        <h3 className="text-base font-semibold">Messages</h3>
        {!sample && <Button type="button" variant="ghost" className="min-h-11" onClick={() => void load()}>Refresh</Button>}
      </div>
      {messages.length ? (
        <ol className="divide-y divide-line" aria-live="polite" aria-relevant="additions text">
          {messages.map((message) => (
            <li key={message.id} className="space-y-1 py-3">
              <p className="text-base text-muted-foreground">
                {message.sender === side ? "You" : side === "client" ? brief.creator_name : brief.client_name}
                <time dateTime={message.created_at} className="ml-2 font-mono">
                  {formatDateIn(message.created_at, { hour: "numeric", minute: "2-digit" })}
                </time>
              </p>
              <p className="whitespace-pre-wrap text-base [overflow-wrap:anywhere]">{message.body}</p>
            </li>
          ))}
        </ol>
      ) : <p className="text-base text-muted-foreground">No replies yet.</p>}
      {pending && (
        <form className="space-y-2" onSubmit={(event) => void send(event)}>
          <label htmlFor={inputId} className="text-base font-medium">Message</label>
          <textarea id={inputId} value={body} maxLength={MESSAGE_MAX_LENGTH} required rows={3}
            aria-describedby={`${inputId}-hint`} onChange={(event) => setBody(event.target.value)}
            className="block w-full rounded-sm border border-line bg-background px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary" />
          <p id={`${inputId}-hint`} className="text-base text-muted-foreground">{side === "creator" ? "Accept the enquiry to message the client on WhatsApp." : CONTACT_HINT + "."}</p>
          {sendError && <p role="alert" className="text-base text-destructive">{sendError}</p>}
          <Button type="submit" className="min-h-11" disabled={busy || !body.trim()}>
            {busy ? "Sending…" : "Send message"}
          </Button>
        </form>
      )}
      {error && <p role="alert" className="text-base text-destructive">{error}</p>}
    </section>
  );
}
