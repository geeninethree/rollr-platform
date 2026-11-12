import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { decodeShortlist } from "@/lib/shortlist-codec";
import { loadShowcase, siteOrigin } from "@/lib/showcase";
import { isBusy, shortDay } from "@/lib/busy-dates";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import { coverForMode } from "@/lib/portfolio";
import type { CreatorCardModel } from "@/lib/types";

type Props = { params: { payload: string } };

export const metadata: Metadata = {
  title: "Our shortlist",
  description: "A shortlist of Mumbai photographers, videographers and editors on ROLLR.",
  robots: { index: false, follow: false },
};

export default async function ShortlistPage({ params }: Props) {
  const { handles, date } = decodeShortlist(params.payload);
  const loaded = await Promise.all(handles.map((h) => loadShowcase(h)));
  const creators = loaded.map((l) => l.creator).filter(Boolean) as CreatorCardModel[];
  const url = `${siteOrigin()}/s/${params.payload}`;
  const text = `Our shortlist on ROLLR${date ? ` for ${shortDay(date)}` : ""} — which one do you like?\n${url}`;

  return (
    <div className="page-shell pb-28 pt-10">
      <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.2em] text-foreground/60">ROLLR</Link>
      <p className="frame-no mt-8">SHORTLIST · {creators.length}</p>
      <h1 className="display-xl mt-2 text-6xl sm:text-8xl">Which one do we book?</h1>
      {date && <p className="mt-3 font-mono text-sm text-primary">For {shortDay(date)}</p>}

      <ul className="mt-10 grid gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {creators.map((c, i) => {
          const mode = hasService(c, "shoot") ? "shoot" : "edit";
          const price = displayPriceForMode(c, mode);
          const busy = date ? isBusy(c.busy_dates, date) : false;
          return (
            <li key={c.id}>
              <Link href={`/@${c.handle}`} className="group block">
                <div className="media-frame relative aspect-[4/5] bg-secondary">
                  <Image src={coverForMode(c, mode)} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" draggable={false} />
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <span className="frame-no">{String(i + 1).padStart(2, "0")}A</span>
                  <span className="font-mono text-[11px] text-foreground/70">{price > 0 ? `Starts from ${formatPriceInr(price)}` : "Price on request"}</span>
                </div>
                <h2 className="mt-1 text-2xl group-hover:text-primary">{c.full_name}</h2>
                <p className="text-[13px] text-foreground/65">{c.tagline}</p>
                {date && (
                  <p className={`mt-1 font-mono text-[10px] uppercase tracking-wider ${busy ? "text-grease" : "text-primary"}`}>
                    {busy ? `Booked on ${shortDay(date)}` : `● Free on ${shortDay(date)}`}
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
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
      </div>
    </div>
  );
}
