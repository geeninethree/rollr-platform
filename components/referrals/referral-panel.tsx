"use client";

import { useCallback, useEffect, useState } from "react";
import { Gift, Loader2, Users } from "lucide-react";
import { CopyLinkButton } from "@/components/share/copy-link-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPriceInr } from "@/lib/format";
import {
  fetchMyReferralStats,
  REFERRAL_CASHBACK_INR,
  referralSignupUrl,
  type ReferralReward,
} from "@/lib/referrals";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  connectionErrorMessage,
  humanizeSaveError,
} from "@/lib/user-messages";

/** Flip to true when referral cashback goes live */
const REFERRALS_ACTIVE = false;

export function ReferralPanel({ userId }: { userId: string }) {
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [earnedCount, setEarnedCount] = useState(0);
  const [earnedTotal, setEarnedTotal] = useState(0);
  const [rewards, setRewards] = useState<ReferralReward[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(connectionErrorMessage());
      setLoading(false);
      return;
    }
    setLoading(true);
    const stats = await fetchMyReferralStats(supabase, userId);
    setCode(stats.code);
    setPendingCount(stats.pendingCount);
    setEarnedCount(stats.earnedCount);
    setEarnedTotal(stats.earnedTotalInr);
    setRewards(stats.rewards);
    if (stats.error) {
      setError(humanizeSaveError(stats.error));
    } else {
      setError(null);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    setOrigin(window.location.origin);
    void load();
  }, [load]);

  if (loading) {
    return (
      <Card className="border-border bg-card/80">
        <CardContent className="flex items-center gap-2 py-8 text-base text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading referral…
        </CardContent>
      </Card>
    );
  }

  const inviteUrl = code && origin ? referralSignupUrl(origin, code) : "";

  return (
    <Card className="border-border bg-card/80 opacity-95">
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <Gift className="h-4 w-4 shrink-0 text-muted-foreground" />
          Invite freelancers
          <span className="rounded-full border border-line bg-card px-2 py-0.5 text-base font-semibold uppercase tracking-wide text-paper">
            Coming soon
          </span>
        </CardTitle>
        <p className="text-base leading-relaxed text-muted-foreground">
          Invite link is ready to share. Cashback (₹{REFERRAL_CASHBACK_INR} when someone you invite publishes their profile) is on hold during the early release.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <p className="rounded-md border border-line bg-card px-3 py-2 text-base text-paper">
            {error}
          </p>
        )}

        {code && inviteUrl && (
          <div className={`space-y-2 ${!REFERRALS_ACTIVE ? "opacity-50" : ""}`}>
            <p className="text-base font-medium text-muted-foreground">
              Your invite code (preview only):{" "}
              <span className="font-mono text-base font-semibold text-muted-foreground">
                {code}
              </span>
            </p>
            <div className="rounded-lg border border-border bg-background/50 px-3 py-2">
              <p className="break-all font-mono text-base text-muted-foreground">
                {inviteUrl}
              </p>
            </div>
            {REFERRALS_ACTIVE ? (
              <CopyLinkButton
                url={inviteUrl}
                label="Copy invite link"
                shareTitle="Join ROLLR"
                shareText={`Use my invite to list your work on ROLLR.`}
              />
            ) : (
              <p className="text-base text-muted-foreground">
                You can share invites once referrals open.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 text-center opacity-60">
          <div className="rounded-lg border border-border bg-background/40 p-2">
            <p className="text-lg font-semibold font-mono tabular-nums">{pendingCount}</p>
            <p className="text-base text-muted-foreground">Pending</p>
          </div>
          <div className="rounded-lg border border-border bg-background/40 p-2">
            <p className="text-lg font-semibold font-mono tabular-nums">{earnedCount}</p>
            <p className="text-base text-muted-foreground">Onboarded</p>
          </div>
          <div className="rounded-lg border border-border bg-background/40 p-2">
            <p className="text-lg font-semibold font-mono tabular-nums">
              {formatPriceInr(earnedTotal)}
            </p>
            <p className="text-base text-muted-foreground">Earned*</p>
          </div>
        </div>
        <p className="text-base text-muted-foreground">
          *You can see your rewards here. You can’t redeem them yet.
        </p>

        {rewards.length > 0 && (
          <div className="space-y-1.5 opacity-60">
            <p className="flex items-center gap-1.5 text-base font-medium text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              Activity (test data)
            </p>
            <ul className="max-h-32 space-y-1 overflow-y-auto text-base">
              {rewards.map((r) => (
                <li
                  key={r.id}
                  className="flex justify-between gap-2 rounded-md border border-border/60 px-2 py-1.5"
                >
                  <span className="text-muted-foreground">
                    {r.status === "earned" || r.status === "paid"
                      ? "Published"
                      : "Signed up"}
                  </span>
                  <span className="text-muted-foreground">
                    {r.status === "earned" || r.status === "paid"
                      ? `+₹${r.amount_inr}`
                      : "Pending publish"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
