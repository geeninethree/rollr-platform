import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** White printable card shell used by all creator documents. */
export function PrintDocShell({
  children,
  className,
  kicker = "Document",
  number,
  dateLine,
  status,
}: {
  children: ReactNode;
  className?: string;
  kicker?: string;
  number?: string;
  dateLine?: string;
  status?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto max-w-[720px] bg-card text-paper print:bg-white print:text-ink",
        className
      )}
    >
      <div className="border border-line print:border-paper-dim break-words p-4 sm:p-10 print:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line print:border-paper-dim pb-6">
          <div>
            <p
              className="text-lg font-semibold tracking-[0.2em]"
              style={{ letterSpacing: "0.18em" }}
            >
              R<span className="text-primary print:text-ink">◎</span>LLR
            </p>
            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-paper-dim print:text-ink">
              Creator document
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
              {kicker}
            </p>
            {number && (
              <p className="mt-1 font-mono text-xl font-semibold">{number}</p>
            )}
            {dateLine && (
              <p className="mt-2 text-sm text-paper-dim print:text-ink">{dateLine}</p>
            )}
            {status && (
              <p className="mt-1 font-mono text-xs font-medium uppercase tracking-wide text-primary print:text-ink">
                {status}
              </p>
            )}
          </div>
        </div>
        {children}
        <p className="mt-10 text-sm leading-relaxed text-paper-dim print:text-ink">
          This document is issued by the creator. ROLLR is a directory platform
          and is not a party to the engagement, does not collect payment, and is
          not responsible for tax compliance.
        </p>
      </div>
    </div>
  );
}
