import { NextResponse } from "next/server";
import { getEmailSiteUrl, getNotifyAdminEmails, sendEmail, waitlistAdminEmail } from "@/lib/email";
import { hashRateKey, limit } from "@/lib/rate-limit";
import { clientIp, getServiceSupabase } from "@/lib/server-supabase";

export async function POST(req: Request) {
  const body: { id?: unknown } | null = await req.json().catch(() => null);
  const id = body?.id;
  if (typeof id !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const service = getServiceSupabase();
  const admins = getNotifyAdminEmails();
  if (!service || !admins.length) return NextResponse.json({ ok: true, skipped: true });

  if (!(await limit(`notify:waitlist:${await hashRateKey(clientIp(req))}`, 10, 60))) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  const { data, error } = await service.rpc("claim_waitlist_notification", { p_id: id });
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  const signup = data?.[0];
  if (!signup) return NextResponse.json({ ok: true, skipped: true });

  const mail = waitlistAdminEmail({
    fullName: signup.full_name.slice(0, 120),
    email: signup.email.slice(0, 200),
    phone: signup.phone?.slice(0, 40),
    role: signup.role,
    primaryCategory: signup.primary_category?.slice(0, 80),
    notes: signup.notes?.slice(0, 1000),
    adminUrl: `${getEmailSiteUrl()}/admin`,
  });
  const result = await sendEmail({ to: admins, ...mail });
  return NextResponse.json({ ok: result.ok, skipped: result.skipped }, { status: result.ok ? 200 : 502 });
}
