"use client";

import { fetchMyProfile } from "@/lib/my-profile";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  computeTotals,
  createInvoice,
  draftFromInquiry,
  fetchMyInvoices,
  formatInvoiceMoney,
  type CreateInvoiceInput,
  type Invoice,
  type InvoiceLineItem,
} from "@/lib/invoices";
import { fetchMyInquiries } from "@/lib/inquiries";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Inquiry } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function InvoicesPage() {
  return (
    <Suspense
      fallback={
        <div className="page-shell flex items-center gap-2 py-16 text-base text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading invoices…
        </div>
      }
    >
      <InvoicesInner />
    </Suspense>
  );
}

function InvoicesInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillInquiry = searchParams.get("inquiry");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [accepted, setAccepted] = useState<Inquiry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(Boolean(prefillInquiry));
  const [origin, setOrigin] = useState("");

  const [form, setForm] = useState<CreateInvoiceInput>({
    seller_name: "",
    seller_email: "",
    seller_phone: "",
    seller_gstin: "",
    client_name: "",
    client_email: "",
    client_phone: "",
    line_items: [{ description: "Creative services", quantity: 1, unit_amount: 0 }],
    gst_percent: 0,
    payment_note:
      "Pay the freelancer directly by UPI or bank transfer. ROLLR does not collect payment.",
    notes: "",
  });

  const totals = useMemo(
    () => computeTotals(form.line_items, form.gst_percent || 0),
    [form.line_items, form.gst_percent]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Couldn’t connect. Try again.");
      setLoading(false);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.replace("/login?next=/invoices");
      return;
    }
    setUserId(user.id);

    const { data: profile } = { data: await fetchMyProfile(supabase, user.id) };

    setForm((f) => ({
      ...f,
      seller_name:
        f.seller_name ||
        profile?.full_name ||
        user.email?.split("@")[0] ||
        "",
      seller_email: f.seller_email || profile?.email || user.email || "",
      seller_phone: f.seller_phone || profile?.phone || "",
    }));

    const inv = await fetchMyInvoices(supabase, user.id);
    if (inv.error) setError(inv.error);
    setInvoices(inv.invoices);

    const briefs = await fetchMyInquiries();
    setAccepted(briefs.items.filter((i) => i.status === "accepted"));

    if (prefillInquiry) {
      const match = briefs.items.find((i) => i.id === prefillInquiry);
      if (match) {
        setForm((f) => ({
          ...f,
          ...draftFromInquiry(match, {
            name: profile?.full_name || user.email?.split("@")[0] || "Freelancer",
            email: profile?.email || user.email || undefined,
            phone: profile?.phone || undefined,
          }),
        }));
        setShowForm(true);
      }
    }

    setLoading(false);
  }, [router, prefillInquiry]);

  useEffect(() => {
    setOrigin(window.location.origin);
    void load();
  }, [load]);

  function updateLine(i: number, patch: Partial<InvoiceLineItem>) {
    setForm((f) => {
      const line_items = f.line_items.map((li, idx) =>
        idx === i ? { ...li, ...patch } : li
      );
      return { ...f, line_items };
    });
  }

  function addLine() {
    setForm((f) => ({
      ...f,
      line_items: [
        ...f.line_items,
        { description: "", quantity: 1, unit_amount: 0 },
      ],
    }));
  }

  function removeLine(i: number) {
    setForm((f) => ({
      ...f,
      line_items:
        f.line_items.length <= 1
          ? f.line_items
          : f.line_items.filter((_, idx) => idx !== i),
    }));
  }

  function prefillFromBrief(inquiry: Inquiry) {
    setForm((f) => ({
      ...f,
      ...draftFromInquiry(inquiry, {
        name: f.seller_name,
        email: f.seller_email,
        phone: f.seller_phone,
      }),
    }));
    setShowForm(true);
  }

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || saving) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setSaving(true);
    setError(null);
    const result = await createInvoice(supabase, userId, form);
    setSaving(false);
    if (result.error || !result.invoice) {
      setError(result.error || "Couldn’t create invoice.");
      return;
    }
    router.push(`/invoices/${result.invoice.id}`);
  }

  if (loading) {
    return (
      <div className="page-shell flex items-center gap-2 py-16 text-base text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading invoices…
      </div>
    );
  }

  return (
    <div className="workspace">
      <div className="editorial-shell max-w-5xl space-y-10 py-10 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-line pb-6">
          <div className="space-y-2">
            <p className="editorial-meta font-medium uppercase tracking-[0.14em] text-primary">
              Free tools
            </p>
            <h1 className="editorial-title">
              Invoices
            </h1>
            <p className="max-w-lg text-base text-paper-dim">
              Generate invoices for clients after a job. You are the seller —
              ROLLR never takes a cut or collects payment.
            </p>
          </div>
          <Button
            type="button"
            className="font-semibold"
            onClick={() => setShowForm((v) => !v)}
          >
            <Plus className="h-4 w-4" />
            {showForm ? "Hide form" : "New invoice"}
          </Button>
        </div>

        {error && (
          <p className="border-y border-line bg-card px-4 py-3 text-base text-paper">
            {error}
          </p>
        )}

        {accepted.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">
                From accepted enquiries
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {accepted.slice(0, 6).map((inq) => (
                <button
                  key={inq.id}
                  type="button"
                  onClick={() => prefillFromBrief(inq)}
                  className="flex w-full items-center justify-between gap-3 border-y border-line bg-card px-3 py-2.5 text-left text-base transition-colors hover:bg-card hover:text-primary"
                >
                  <span className="min-w-0">
                    <span className="font-medium text-paper">
                      {inq.client_name}
                    </span>
                    <span className="mt-0.5 block truncate text-base text-paper-dim">
                      {inq.category} · {inq.location}
                    </span>
                  </span>
                  <span className="shrink-0 text-base font-medium text-primary">
                    Use details →
                  </span>
                </button>
              ))}
            </CardContent>
          </Card>
        )}

        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle className="font-condensed text-2xl font-extrabold uppercase text-paper">
                Create invoice
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void onCreate(e)} className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-base text-paper-dim">Your name</label>
                    <Input
                      required
                      value={form.seller_name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, seller_name: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base text-paper-dim">Your email</label>
                    <Input
                      type="email"
                      value={form.seller_email || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, seller_email: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base text-paper-dim">Your phone</label>
                    <Input
                      value={form.seller_phone || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, seller_phone: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-base text-paper-dim">
                      GSTIN (optional)
                    </label>
                    <Input
                      value={form.seller_gstin || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, seller_gstin: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-base text-paper-dim">Client name</label>
                    <Input
                      required
                      value={form.client_name}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, client_name: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base text-paper-dim">Client phone</label>
                    <Input
                      value={form.client_phone || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, client_phone: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-base text-paper-dim">Client email</label>
                    <Input
                      type="email"
                      value={form.client_email || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, client_email: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-base font-medium text-paper-dim">
                      Line items
                    </p>
                    <button
                      type="button"
                      onClick={addLine}
                      className="inline-flex min-h-11 items-center text-base font-medium text-primary hover:underline"
                    >
                      + Add line
                    </button>
                  </div>
                  {form.line_items.map((li, i) => (
                    <div
                      key={i}
                      className="grid gap-2 border-y border-line p-3 sm:grid-cols-[1fr_80px_110px_auto]"
                    >
                      <Input
                        required
                        placeholder="Description"
                        value={li.description}
                        onChange={(e) =>
                          updateLine(i, { description: e.target.value })
                        }
                        className="bg-background/50"
                      />
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        placeholder="Qty"
                        value={li.quantity || ""}
                        onChange={(e) =>
                          updateLine(i, {
                            quantity: Number(e.target.value) || 0,
                          })
                        }
                        className="bg-background/50"
                      />
                      <Input
                        type="number"
                        min={0}
                        step={100}
                        placeholder="₹ amount"
                        value={li.unit_amount || ""}
                        onChange={(e) =>
                          updateLine(i, {
                            unit_amount: Number(e.target.value) || 0,
                          })
                        }
                        className="bg-background/50"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeLine(i)}
                        disabled={form.line_items.length <= 1}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-base text-paper-dim">GST %</label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={form.gst_percent ?? 0}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          gst_percent: Number(e.target.value) || 0,
                        }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-base text-paper-dim">Due date</label>
                    <Input
                      type="date"
                      value={form.due_date || ""}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, due_date: e.target.value }))
                      }
                      className="bg-background/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-base text-paper-dim">Payment note</label>
                  <Input
                    value={form.payment_note || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, payment_note: e.target.value }))
                    }
                    placeholder="UPI / bank details"
                    className="bg-background/50"
                  />
                </div>

                <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-base">
                  <div className="flex justify-between text-paper-dim">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatInvoiceMoney(totals.subtotal)}
                    </span>
                  </div>
                  {totals.gst_amount > 0 && (
                    <div className="mt-1 flex justify-between text-paper-dim">
                      <span>GST</span>
                      <span className="font-mono tabular-nums">
                        {formatInvoiceMoney(totals.gst_amount)}
                      </span>
                    </div>
                  )}
                  <div className="mt-2 flex justify-between font-semibold text-primary">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatInvoiceMoney(totals.total)}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full font-semibold"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Creating…
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" /> Create invoice
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          <h2 className="editorial-meta font-medium uppercase tracking-[0.12em] text-paper-dim">
            Your invoices
          </h2>
          {invoices.length === 0 ? (
            <p className="border-y border-line px-4 py-10 text-center text-base text-paper-dim">
              No invoices yet. Create one or use the details from an accepted enquiry.
            </p>
          ) : (
            <ul className="space-y-2">
              {invoices.map((inv) => (
                <li key={inv.id}>
                  <Link
                    href={`/invoices/${inv.id}`}
                    className={cn(
                      "flex flex-wrap items-center justify-between gap-3 border-y border-line bg-card px-4 py-3 transition-colors hover:bg-card hover:text-primary"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-paper">
                        {inv.client_name}
                      </p>
                      <p className="text-base text-paper-dim">
                        {inv.invoice_number} · {inv.issue_date}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="capitalize">
                        {inv.status}
                      </Badge>
                      <span className="font-semibold font-mono tabular-nums text-primary">
                        {formatInvoiceMoney(inv.total)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="border-t border-line pt-2 text-base text-paper-dim [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
          <Link href="/inbox" className="text-primary hover:underline">
            ← Inbox
          </Link>
          {origin && (
            <span className="mx-2">·</span>
          )}
          Share links use a private token — only people with the link can open.
        </p>
      </div>
    </div>
  );
}
