import { SAMPLE_ENQUIRY_NOTICE } from "@/lib/sample-profile";
import { SampleProfileLabel } from "@/components/creators/sample-profile-label";
import { cache } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { decodeShortlist } from "@/lib/shortlist-codec";
import { loadShowcaseCreator, showcasePath, siteOrigin } from "@/lib/showcase";
import { isAvailabilityStale, isBusy, shortDay, STALE_AVAILABILITY_LABEL } from "@/lib/busy-dates";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { coverForMode } from "@/lib/portfolio";
import { creatorIsDiscoverable, NOT_TAKING_BOOKINGS } from "@/lib/plans";

type Props = { params: Promise<{ payload: string }> };

export const dynamic = "force-dynamic";

const loadShortlist = cache(async (payload: string) => {
  const { handles, date } = decodeShortlist(payload);
  const loaded = await Promise.all(handles.map(loadShowcaseCreator));
  const creators = loaded.flatMap(({ creator, acceptingBriefs }) =>
    creator && creatorIsDiscoverable(creator) ? [{ creator, acceptingBriefs }] : []
  );
  return { creators, date };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { creators } = await loadShortlist((await params).payload);
  return {
    title: "Our saved profiles",
    description: creators.some(({ creator }) => creator.is_sample)
      ? "This ROLLR shortlist includes sample profiles."
      : "Saved profiles of photographers, videographers and editors on ROLLR.",
  };
}

export default async function ShortlistPage({ params }: Props) {
  const { payload } = await params;
  const { creators, date } = await loadShortlist(payload);
  const url = `${siteOrigin()}/s/${encodeURIComponent(payload)}`;
  const text = `Our saved profiles on ROLLR${date ? ` for ${shortDay(date)}` : ""} — which one do you like?${creators.some(({ creator }) => creator.is_sample) ? "\nIncludes sample profiles." : ""}\n${url}`;

  return (
    <div className="page-shell pb-28 pt-10">
      <Link href="/" className="inline-flex min-h-11 items-center font-mono text-sm uppercase tracking-[0.2em] text-paper-dim">ROLLR</Link>
      <p className="frame-no mt-8">SAVED · {creators.length}</p>
      <h1 className="display-xl mt-2 text-5xl sm:text-8xl">{creators.length > 0 && creators.every(({ creator }) => creator.is_sample) ? "Our saved profiles" : "Which one do we book?"}</h1>
      {date && <p className="mt-3 font-mono text-sm text-primary">For {shortDay(date)}</p>}
      {!creators.length && <p className="mt-6 text-paper-dim">No available profiles on this list. <Link href="/photographers" className="text-primary underline">Browse photographers</Link></p>}

      <ul className="mt-10 grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {creators.map(({ creator: c, acceptingBriefs }, i) => {
          const mode = hasService(c, "shoot") ? "shoot" : "edit";
          const price = displayPriceForMode(c, mode);
          const busy = date ? isBusy(c.busy_dates, date) : false;
          const stale = isAvailabilityStale(c.availability_confirmed_at);
          const cover = coverForMode(c, mode);
          return (
            <li key={c.id}>
              <Link href={showcasePath(c.handle ?? c.id)} className="group block">
                <div className="media-frame relative aspect-[4/5] bg-secondary">
                  {cover && <Image src={cover} alt="" fill sizes="(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 48vw, 33vw" className="object-cover" draggable={false} />}
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="frame-no">{String(i + 1).padStart(2, "0")}A</span>
                  <span className="font-mono text-sm text-paper-dim">{price > 0 ? `Starts from ${formatPriceInr(price)}` : "Price on request"}</span>
                </div>
                <h2 className="mt-1 text-2xl group-hover:text-primary">{c.full_name}</h2>
                {c.is_sample && <SampleProfileLabel />}
                <p className="text-sm text-paper-dim">{c.tagline}</p>
                {!acceptingBriefs && <p className="mt-1 text-sm text-paper-dim">{c.is_sample ? SAMPLE_ENQUIRY_NOTICE : NOT_TAKING_BOOKINGS}</p>}
                {date && acceptingBriefs && (
                  <p className={`mt-1 font-mono text-sm uppercase tracking-wider ${busy ? "text-grease" : stale ? "text-muted-foreground" : "text-primary"}`}>
                    {busy ? `Booked on ${shortDay(date)}` : stale ? STALE_AVAILABILITY_LABEL : `● Free on ${shortDay(date)}`}
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {creators.length > 0 && <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto flex max-w-md gap-3">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 flex-1 items-center justify-center bg-primary font-bold text-primary-foreground active:scale-[0.97]"
          >
            Send on WhatsApp
          </a>
        </div>
      </div>}
    </div>
  );
}
