"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  earningsToCsv,
  summarizeEarnings,
} from "@/lib/clients-folder";
import { fetchMyInvoices, formatInvoiceMoney, type Invoice } from "@/lib/invoices";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export default function EarningsPage() {
  const router = useRouter();
  const yearNow = new Date().getFullYear();
  const [year, setYear] = useState(yearNow);
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Couldn’t connect.");
      setLoading(false);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login?next=/earnings");
      return;
    }
    const inv = await fetchMyInvoices(supabase, user.id);
    if (inv.error) setError(inv.error);
    setInvoices(inv.invoices);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = useMemo(
    () => summarizeEarnings(invoices, year),
    [invoices, year]
  );

  function downloadCsv() {
    const csv = earningsToCsv(invoices, year);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rollr-earnings-${year}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="page-shell flex items-center gap-2 py-16 text-base text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading earnings…
      </div>
    );
  }

  return (
    <div className="workspace">
      <div className="editorial-shell max-w-5xl space-y-10 py-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
          <div className="space-y-2">
            <p className="editorial-meta font-medium uppercase tracking-[0.14em] text-primary">
              Creator tools
            </p>
            <h1 className="editorial-title">
              Earnings / GST
            </h1>
            <p className="max-w-lg text-base text-paper-dim">
              Summary from your ROLLR invoices. For your books only — not a tax filing.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="min-h-11 rounded-md border border-input bg-background/50 px-3 text-base"
            >
              {[yearNow, yearNow - 1, yearNow - 2].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <Button type="button" variant="outline" onClick={downloadCsv}>
              <Download className="h-4 w-4" /> CSV
            </Button>
          </div>
        </div>

        {error && (
          <p className="border-y border-line bg-card px-4 py-3 text-base text-paper">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">Paid total</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold font-mono tabular-nums text-primary">
                {formatInvoiceMoney(summary.totalPaid)}
              </p>
              <p className="mt-1 text-base text-paper-dim">
                {summary.paidCount} paid invoice{summary.paidCount === 1 ? "" : "s"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">GST on paid</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold font-mono tabular-nums text-paper">
                {formatInvoiceMoney(summary.totalGstOnPaid)}
              </p>
              <p className="mt-1 text-base text-paper-dim">
                From invoices with GST % set
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">Invoiced (all open+paid)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold font-mono tabular-nums text-paper">
                {formatInvoiceMoney(summary.totalInvoiced)}
              </p>
              <p className="mt-1 text-base text-paper-dim">
                {summary.invoiceCount} docs · {summary.draftOrSentCount} unpaid
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">By month (paid)</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-line">
              {summary.byMonth.map((m) => (
                <li
                  key={m.month}
                  className="flex items-center justify-between gap-3 py-3 text-base"
                >
                  <span className="text-paper-dim">{MONTHS[m.month - 1]}</span>
                  <span className="font-mono tabular-nums text-paper">
                    {m.count > 0
                      ? `${formatInvoiceMoney(m.paid)} · ${m.count}`
                      : "—"}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <p className="text-center text-base text-paper-dim">
          <Link href="/invoices" className="text-primary hover:underline">
            Invoices
          </Link>
          {" · "}
          <Link href="/tools" className="text-primary hover:underline">
            All tools
          </Link>
        </p>
      </div>
    </div>
  );
}
