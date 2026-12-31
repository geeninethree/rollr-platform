"use client";

import { SampleProfileLabel } from "@/components/creators/sample-profile-label";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUpRight, MessageSquare, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Sheet } from "@/components/ui/sheet";
import { briefStartHref } from "@/lib/brief-prefill";
import { categoryBySlug } from "@/lib/categories";
import { CITIES, displayCity } from "@/lib/cities";
import type { ConciergeReply } from "@/lib/concierge";
import { pressScale, spring } from "@/lib/motion";

type Exchange = { prompt: string; reply?: ConciergeReply; failed?: boolean };
const creatorPages = ["/tools", "/list", "/guides/creators"];
const publicPages = new Set(["/", "/tools", "/list", "/start", "/job-board", "/install", "/privacy", "/terms", "/refunds", "/guides/clients", "/guides/creators"]);

function starterPrompts(pathname: string) {
  const [first, second] = CITIES.map(({ name }) => name);
  const faq = ["How does WhatsApp privacy work?", "List my work"];
  if (creatorPages.includes(pathname)) return ["What free tools can I use?", "Is there a fee to list my work?", ...faq];
  if (pathname === "/videographers") return [`${second} videographer for reels`, `${first} concert videographer under ₹50k`, ...faq];
  if (pathname === "/editors") return [`${first} editor for reels under ₹25k`, `${second} editor for wedding videos`, ...faq];
  return [`${first} wedding photographer under ₹50k`, pathname === "/photographers" ? `${second} corporate event shoot` : `${second} videographer for reels`, ...faq];
}

export function RollrConcierge() {
  const pathname = usePathname();
  const craft = categoryBySlug(pathname.slice(1));
  const profile = /^\/(?:@|c\/|creators\/)/.test(pathname);
  if (!publicPages.has(pathname) && !craft && !profile) return null;
  return <ConciergeChat key={pathname} pathname={pathname} profile={profile} />;
}

function ConciergeChat({ pathname, profile }: { pathname: string; profile: boolean }) {
  const reduce = useReducedMotion();
  const id = useId();
  const thread = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState(false);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (thread.current && exchanges.length > 0) thread.current.scrollTop = thread.current.scrollHeight;
  }, [exchanges, pending, open]);

  async function ask(value: string) {
    const question = value.trim();
    if (!question || question.length > 600 || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setPrompt("");
    setExchanges((items) => [...items, { prompt: displayCity(question) }]);
    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: question, pathname }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Search unavailable");
      const reply = await response.json() as ConciergeReply;
      setExchanges((items) => [...items.slice(0, -1), { prompt: displayCity(question), reply }]);
    } catch {
      if (!controller.signal.aborted) setExchanges((items) => [...items.slice(0, -1), { prompt: displayCity(question), failed: true }]);
    } finally {
      if (!controller.signal.aborted) setPending(false);
      request.current = null;
    }
  }

  const fallback = briefStartHref({ craft: categoryBySlug(pathname.slice(1))?.slug });
  return (
    <>
      <motion.button type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id + "-panel" : undefined}
        onClick={() => setOpen(true)}
        data-profile={profile || undefined}
        initial={reduce ? false : { y: 8, scale: 0.96 }}
        animate={{ y: 0, scale: 1 }}
        whileHover={reduce ? undefined : { y: -3, scale: 1.025 }}
        whileTap={reduce ? undefined : { scale: pressScale }}
        transition={reduce ? { duration: 0 } : spring.press}
        className="concierge-launcher fixed right-4 z-50 inline-flex min-h-12 items-center gap-2 rounded-md border border-amber bg-amber px-4 text-sm font-bold text-ink sm:right-6">
        <MessageSquare size={18} aria-hidden /> Ask ROLLR
      </motion.button>
      <Sheet open={open} onClose={() => setOpen(false)} labelledBy={id} placement="side"
        className="bg-card" header={
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
            <h2 id={id} className="text-2xl font-bold">Ask ROLLR</h2>
            <button type="button" aria-label="Close Ask ROLLR" onClick={() => setOpen(false)}
              className="grid size-11 shrink-0 place-items-center rounded-md border border-line hover:border-amber hover:text-amber">
              <X size={20} aria-hidden />
            </button>
          </div>
        }>
        <div id={id + "-panel"} ref={thread} onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          <p className="text-paper-dim">Find a photographer, videographer or editor, or ask how ROLLR works.</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Suggested questions">
            {starterPrompts(pathname).map((starter) => (
              <button key={starter} type="button" aria-disabled={pending || undefined} onClick={() => void ask(starter)}
                className="min-h-11 max-w-full rounded-full border border-line px-3 py-1.5 text-left text-xs text-paper hover:border-amber hover:text-amber">
                {starter}
              </button>
            ))}
          </div>
          <div className="space-y-4 [overflow-wrap:anywhere]" role="log" aria-label="Ask ROLLR conversation" aria-live="polite">
            {exchanges.map(({ prompt: question, reply, failed }, index) => (
              <div key={index} className="space-y-3 border-t border-line pt-3">
                <p className="ml-auto w-fit max-w-full rounded-xl bg-ink px-3 py-2 text-paper">
                  <span className="sr-only">You asked. </span>{question}
                </p>
                {reply && <Reply reply={reply} />}
                {failed && (
                  <p>Search is temporarily unavailable. <Link href={fallback} className="text-primary underline underline-offset-4">Start an enquiry</Link>.</p>
                )}
              </div>
            ))}
            {pending && <p className="editorial-meta">Checking ROLLR…</p>}
          </div>
        </div>
        <form className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] gap-2 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6"
          onSubmit={(event) => { event.preventDefault(); void ask(prompt); }}>
          <input type="text" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={600}
            aria-label="Ask a question" placeholder="Ask about a booking or how ROLLR works"
            className="min-h-11 min-w-0 rounded-md border border-line bg-ink px-3 text-base text-paper placeholder:text-paper-dim" />
          <button type="submit" aria-label="Send question" aria-disabled={pending || !prompt.trim()}
            className="grid min-h-11 min-w-11 place-items-center rounded-md bg-amber text-ink aria-disabled:opacity-60">
            <ArrowRight size={21} aria-hidden />
          </button>
        </form>
      </Sheet>
    </>
  );
}

function Reply({ reply }: { reply: ConciergeReply }) {
  return (
    <div className="space-y-3">
      <p className="text-paper">{reply.text}</p>
      {Boolean(reply.cards?.length) && (
        <ul className="divide-y divide-line border-y border-line" aria-label="Matching profiles">
          {reply.cards?.map(({ name, photo, craft, city, price, href, briefHref, isSample }) => (
            <li key={href} className="grid min-w-0 grid-cols-[68px_minmax(0,1fr)] items-start gap-3 py-3 sm:grid-cols-[80px_minmax(0,1fr)]">
              <Link href={href} aria-label={`View ${name}’s profile`}
                className="relative aspect-square overflow-hidden rounded-xl border border-line bg-ink">
                {photo && <Image src={photo} alt="" fill sizes="80px" unoptimized className="object-cover" />}
              </Link>
              <div className="min-w-0">
                <Link href={href} className="inline-flex min-h-7 items-center gap-1.5 font-bold hover:text-primary">
                  {name}<ArrowUpRight size={14} className="shrink-0" aria-hidden />
                </Link>
                <p className="editorial-meta capitalize">{[craft, city].filter(Boolean).join(" · ")}</p>
                <p className="editorial-meta mt-1 text-primary">{price}</p>
                {isSample && <SampleProfileLabel />}
                {briefHref && <Link href={briefHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
                  Send an enquiry to {name}
                </Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {reply.action && (
        <Link href={reply.action.href} className="editorial-action border border-line text-paper hover:border-amber hover:text-amber">
          {reply.action.label} <ArrowUpRight size={16} aria-hidden />
        </Link>
      )}
    </div>
  );
}
