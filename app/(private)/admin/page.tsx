"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { checkIsAdmin } from "@/lib/admin";
import {
  correctCreatorPayment,
  fetchListingsByStatus,
  recordCreatorPayment,
  setListingStatus,
  type AdminListingRow,
} from "@/lib/admin-listings";
import { LAUNCH_FREE, PLAN_COPY } from "@/lib/plans";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  activateRecruiterByEmail,
  fetchWaitlist,
  updateWaitlistStatus,
  waitlistRoleLabel,
  type WaitlistSignup,
  type WaitlistStatus,
} from "@/lib/waitlist";
import { cn } from "@/lib/utils";

const WAITLIST_STATUSES: WaitlistStatus[] = [
  "pending",
  "contacted",
  "approved",
  "rejected",
];

type Tab = "waitlist" | "listings" | "payments";

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [tab, setTab] = useState<Tab>("listings");
  const [rows, setRows] = useState<WaitlistSignup[]>([]);
  const [listings, setListings] = useState<AdminListingRow[]>([]);
  const [published, setPublished] = useState<AdminListingRow[]>([]);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase not configured");
      setLoading(false);
      return;
    }

    const { data: auth } = await supabase.auth.getUser();
    const userEmail = auth.user?.email ?? null;
    setEmail(userEmail);

    let isAdminFlag: boolean | null = null;
    if (auth.user) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", auth.user.id)
        .maybeSingle();
      isAdminFlag = (prof?.is_admin as boolean | undefined) ?? null;
    }

    const ok = await checkIsAdmin({ email: userEmail, isAdminFlag });
    if (!ok) {
      setAllowed(false);
      setLoading(false);
      return;
    }

    setAllowed(true);

    // Admin UI requires profiles.is_admin (email allowlist is not enough / not used in browser)
    if (!isAdminFlag) {
      setAllowed(false);
      setError(
        `Admin requires profiles.is_admin = true. In Supabase SQL: update public.profiles set is_admin = true where email = '${userEmail || "you@example.com"}';`
      );
      setLoading(false);
      return;
    }

    const [wl, li, live] = await Promise.all([
      fetchWaitlist(supabase),
      fetchListingsByStatus(supabase, "pending_review"),
      fetchListingsByStatus(supabase, "previously_published"),
    ]);
    if (wl.error || li.error || live.error) {
      const raw = wl.error || li.error || live.error || "";
      const lower = raw.toLowerCase();
      let hint = "";
      if (
        lower.includes("column") ||
        lower.includes("does not exist") ||
        lower.includes("relation")
      ) {
        hint = " — run migrations 00008–00014 in Supabase SQL Editor.";
      }
      setError(`${raw}${hint}`);
    } else setError(null);
    setRows(wl.rows);
    setListings(li.rows);
    setPublished(live.rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(id: string, status: WaitlistStatus) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setBusyId(id);
    const row = rows.find((r) => r.id === id);
    const result = await updateWaitlistStatus(supabase, id, status);
    if (result.error) {
      setBusyId(null);
      setError(result.error);
      return;
    }
    // Approving recruiter waitlist → try activate multi-job on their account
    if (status === "approved" && row?.role === "recruiter") {
      const act = await activateRecruiterByEmail(supabase, row.email);
      if (!act.ok) {
        setError(
          `Waitlist approved. Multi-job activation: ${act.error}`
        );
      }
    }
    setBusyId(null);
    setRows((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status, updated_at: new Date().toISOString() }
          : r
      )
    );
  }

  async function setListing(id: string, status: "published" | "rejected" | "draft", reason?: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setBusyId(id);
    const result = await setListingStatus(supabase, id, status, reason);
    if (result.error) {
      const refreshed = await fetchListingsByStatus(supabase);
      if (!refreshed.error) setListings(refreshed.rows);
      setBusyId(null);
      setError(result.error);
      return;
    }
    // Email creator (Resend if configured)
    try {
      const res = await fetch("/api/notify/listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listing_id: id, status }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        skipped?: boolean;
        error?: string;
      };
      if (json.error && !json.skipped) {
        setError(
          `Listing ${status}. Email notify: ${json.error}. Check the email settings and try again.`
        );
      }
    } catch {
      /* non-blocking */
    }
    if (status === "published") {
      const { rows, error } = await fetchListingsByStatus(supabase, "previously_published");
      if (error) setError(error);
      else setPublished(rows);
    }
    setBusyId(null);
    setListings((prev) => prev.filter((l) => l.id !== id));
  }

  async function markPaid(id: string, through: string, correction: boolean, reason: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const end = new Date(`${through}T00:00:00Z`);
    const validDate = Number.isFinite(end.getTime());
    if (!validDate && !correction) {
      setError("Choose a paid-through date.");
      return;
    }
    if (correction && !reason.trim()) {
      setError("Add a reason for changing the paid-through date.");
      return;
    }
    if (validDate) end.setUTCDate(end.getUTCDate() + 1);

    setBusyId(id);
    setError(null);
    setPaymentMessage(null);
    if (correction) {
      const paidUntil = validDate ? end.toISOString() : null;
      const error = await correctCreatorPayment(supabase, id, paidUntil, reason);
      if (error) setError(error);
      else {
        setPublished((rows) => rows.map((row) => row.id === id
          ? { ...row, sub_status: paidUntil ? "active" : "inactive", paid_until: paidUntil } : row));
        setPaymentMessage("Paid-through date corrected.");
      }
      setBusyId(null);
      return;
    }
    const { paidUntil, error } = await recordCreatorPayment(supabase, id, end.toISOString());
    if (error) setError(error);
    if (paidUntil) {
      setPublished((rows) => rows.map((row) =>
        row.id === id ? { ...row, sub_status: "active", paid_until: paidUntil } : row
      ));
      setPaymentMessage("Payment recorded.");
    }
    setBusyId(null);
  }

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading admin…
      </div>
    );
  }

  if (!allowed) {
    const signedIn = Boolean(email);
    return (
      <div className="mx-auto max-w-lg space-y-4 px-4 py-16 text-center">
        <Shield className="mx-auto h-8 w-8 text-muted-foreground" />
        <h1 className="text-xl font-semibold">
          {signedIn ? "No admin access" : "Sign in required"}
        </h1>
        {signedIn ? (
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              You&apos;re signed in as{" "}
              <span className="font-medium text-foreground">{email}</span>, but
              this account isn&apos;t marked as admin.
            </p>
            <p>
              In Supabase → SQL Editor, run once (use your email):
            </p>
            <pre className="overflow-x-auto rounded-lg border border-border bg-secondary/50 px-3 py-2 text-left text-sm text-foreground">
              {`update public.profiles
set is_admin = true
where email = '${email}';`}
            </pre>
            <p className="text-sm">
              Then refresh this page. Only do this for trusted ops accounts.
            </p>
            {error && (
              <p className="text-sm text-primary" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            This page is for ROLLR ops only (waitlist + listing review). Sign in
            with the account you use for admin, then we&apos;ll check access.
          </p>
        )}
        <div className="flex justify-center gap-2">
          <Button asChild>
            <Link href="/login?next=/admin">
              {signedIn ? "Switch account" : "Sign in"}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const pendingWl = rows.filter((r) => r.status === "pending").length;

  return (
    <div className="bg-grid-fade">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.18em] text-primary">
              Ops
            </p>
            <h1 className="editorial-title">
              Admin
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {listings.length} listings pending · {pendingWl} waitlist pending ·{" "}
              {email}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true);
              void load();
            }}
          >
            Refresh
          </Button>
        </div>

        <div className="flex gap-2">
          {(
            [
              ["listings", `Listings (${listings.length})`],
              ["waitlist", `Waitlist (${rows.length})`],
              ...(!LAUNCH_FREE ? [["payments", "Listing payments"] as const] : []),
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "rounded-sm border px-3 min-h-11 py-2 text-sm font-medium",
                tab === key
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-secondary text-muted-foreground"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <p
            className="rounded-lg border border-line bg-card px-4 py-3 text-sm text-primary"
            role="alert"
          >
            {error}
          </p>
        )}

        {!LAUNCH_FREE && tab === "payments" && (
          <section className="space-y-3">
            <p className="text-sm text-paper-dim">
              Membership is <span className="font-mono">{PLAN_COPY.prices}</span>. Enter the last date the payment covers.
            </p>
            {paymentMessage && <p role="status" className="text-sm">{paymentMessage}</p>}
            {published.length === 0 ? (
              <p className="text-sm text-muted-foreground">No published listings.</p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {published.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-end justify-between gap-4 py-4">
                    <div>
                      <p>{row.profiles?.full_name || row.tagline || row.id}</p>
                      {row.sub_status === "active" && row.paid_until && (
                        <p className="font-mono text-sm text-muted-foreground">
                          Paid through {new Date(Date.parse(row.paid_until) - 1).toISOString().slice(0, 10)} UTC
                        </p>
                      )}
                    </div>
                    <form
                      className="flex flex-wrap items-end gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);
                        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
                        void markPaid(row.id, String(data.get("through") ?? ""),
                          submitter?.value === "correct", String(data.get("reason") ?? ""));
                      }}
                    >
                      <label className="grid gap-1 text-sm text-muted-foreground">
                        Access through (UTC)
                        <input type="date" name="through" className="h-9 rounded-sm border border-line bg-ink px-2 font-mono text-paper" />
                      </label>
                      <Button size="sm" disabled={busyId !== null}>Mark paid</Button>
                      <label className="grid gap-1 text-sm text-paper-dim">
                        Correction reason
                        <input name="reason" maxLength={500} className="h-9 rounded-sm border border-line bg-ink px-2 text-paper" />
                      </label>
                      <Button size="sm" value="correct" variant="outline" disabled={busyId !== null}>Correct date</Button>
                      <p className="w-full text-sm text-paper-dim">Leave the date empty to remove paid access when correcting.</p>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {tab === "listings" && (
          <ul className="space-y-3">
            {listings.length === 0 ? (
              <li className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
                No listings are waiting for review. To send yours, choose Submit for review in Portfolio.
              </li>
            ) : (
              listings.map((row) => (
                <li key={row.id}>
                  <Card className="border-border bg-card/80">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">
                            {row.profiles?.full_name || "Profile owner"}
                          </CardTitle>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {row.profiles?.email}
                            {row.tagline ? ` · ${row.tagline}` : ""}
                          </p>
                        </div>
                        <Badge className="bg-card text-primary">
                          Pending review
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <p className="text-muted-foreground">
                        {(row.categories || []).join(", ") || "No categories"}
                        {" · "}
                        {(row.sub_regions || []).slice(0, 4).join(", ") ||
                          "No areas"}
                      </p>
                      {row.trialReview && (
                        <form className="space-y-2 border-y border-line py-3" onSubmit={(event) => {
                          event.preventDefault();
                          const reason = new FormData(event.currentTarget).get("reason");
                          if (typeof reason === "string" && reason.trim()) void setListing(row.id, "published", reason);
                        }}>
                          <p>Possible duplicate listing. Matched by {row.trialReview.matched_fields.join(", ")}.</p>
                          <div className="flex flex-wrap gap-2">
                            {row.trialReview.matched_ids.map((id) => (
                              <Link className="font-mono text-sm text-primary" key={id} href={`/creators/${id}`} target="_blank">
                                Earlier listing {id.slice(0, 8)}
                              </Link>
                            ))}
                          </div>
                          <label className="grid gap-1 text-sm text-paper-dim">
                            {LAUNCH_FREE ? "Why should this listing be approved?" : "Why should this listing get a trial?"}
                            <input name="reason" required maxLength={500} className="h-9 rounded-sm border border-line bg-ink px-2 text-paper" />
                          </label>
                          <Button size="sm" disabled={busyId !== null}>{LAUNCH_FREE ? "Approve and publish" : "Allow trial and publish"}</Button>
                        </form>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/creators/${row.id}`} target="_blank">
                            Preview
                          </Link>
                        </Button>
                        {!row.trialReview && <Button
                          size="sm"
                          className="font-semibold"
                          disabled={busyId === row.id}
                          onClick={() => void setListing(row.id, "published")}
                        >
                          Approve &amp; publish
                        </Button>}
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === row.id}
                          onClick={() => void setListing(row.id, "rejected")}
                        >
                          Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))
            )}
          </ul>
        )}

        {tab === "waitlist" && (
          <ul className="space-y-3">
            {rows.length === 0 ? (
              <li className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
                No waitlist entries yet.
              </li>
            ) : (
              rows.map((row) => (
                <li key={row.id}>
                  <Card className="border-border bg-card/80">
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">
                            {row.full_name}
                          </CardTitle>
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            <a
                              href={`mailto:${row.email}`}
                              className="text-primary hover:underline"
                            >
                              {row.email}
                            </a>
                            {row.phone ? ` · ${row.phone}` : ""}
                          </p>
                        </div>
                        <Badge
                          variant={
                            row.status === "pending" ? "default" : "secondary"
                          }
                          className="capitalize"
                        >
                          {row.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <p className="text-muted-foreground">
                        Interest:{" "}
                        <span className="text-foreground">
                          {waitlistRoleLabel(row.role)}
                        </span>
                        {row.primary_category
                          ? ` · ${row.primary_category}`
                          : ""}
                      </p>
                      {row.role === "recruiter" && (
                        <p className="text-sm text-muted-foreground">
                          Approve → tries to set multi-job active on matching
                          account (needs migration 00011 + profiles.is_admin).
                          No auto-email to the user — message them yourself.
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {WAITLIST_STATUSES.map((s) => (
                          <button
                            key={s}
                            type="button"
                            disabled={busyId === row.id || row.status === s}
                            onClick={() => void setStatus(row.id, s)}
                            className={cn(
                              "rounded-md border px-2 min-h-11 py-2 text-sm font-medium capitalize disabled:opacity-50",
                              row.status === s
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-secondary text-muted-foreground"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
