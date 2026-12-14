import { TICKER_AREAS } from "@/lib/cities";

/** Area ticker. Static wrapped list when reduced motion is on. */
export function AreaTicker() {
  const row = (
    <ul className="flex shrink-0 items-center">
      {TICKER_AREAS.map((a) => (
        <li
          key={a}
          className="flex items-center whitespace-nowrap px-4 font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/55"
        >
          {a}
          <span className="ml-8 text-grease" aria-hidden>●</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="border-y border-border py-3" aria-label="Areas we cover">
      <p className="page-shell hidden font-mono text-[11px] uppercase tracking-[0.18em] text-foreground/70 motion-reduce:block">
        {TICKER_AREAS.join(" · ")}
      </p>
      <div className="flex overflow-hidden motion-reduce:hidden">
        <div className="animate-ticker flex w-max will-change-transform">
          {row}
          <div aria-hidden>{row}</div>
        </div>
      </div>
    </div>
  );
}
