/**
 * Notify adapter. Email via Resend (lib/email) today; WhatsApp is always
 * click-to-chat (wa.me) initiated by a person, never automated sends.
 * Every function no-ops (skipped:true) when keys are missing.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  briefAdminCopyEmail,
  briefNotifyEmail,
  emailShell,
  getEmailSiteUrl,
  getNotifyAdminEmails,
  sendEmail,
} from "@/lib/email";

type Svc = SupabaseClient;

/** Email the creator about a new brief exactly once; content comes from the DB row. */
export async function notifyNewBrief(svc: Svc, inquiryId: string) {
  const { data: claimed } = await svc.rpc("claim_brief_notification", { p_inquiry_id: inquiryId });
  if (claimed !== true) return { ok: false, skipped: true, error: "already notified" };
  const { data: inq } = await svc
    .from("inquiries")
    .select("creator_id, creator_name, client_name, category, location, event_date, message")
    .eq("id", inquiryId)
    .single();
  if (!inq) return { ok: false, error: "not found" };
  const { data: to } = await svc.rpc("creator_notify_email", { p_creator_id: inq.creator_id });
  if (!to) return { ok: false, skipped: true, error: "No email address for this listing" };
  const site = getEmailSiteUrl();
  const mail = briefNotifyEmail({
    creatorName: inq.creator_name || "Freelancer",
    clientName: inq.client_name,
    category: inq.category || "Enquiry",
    location: inq.location,
    eventDate: inq.event_date || undefined,
    message: String(inq.message || "").slice(0, 4000),
    inboxUrl: `${site}/inbox?brief=${inquiryId}`,
  });
  const result = await sendEmail({ to: to as string, ...mail });
  const admins = getNotifyAdminEmails().filter((a) => a.toLowerCase() !== String(to).toLowerCase());
  if (admins.length && !result.skipped) {
    const a = briefAdminCopyEmail({
      creatorName: inq.creator_name || "Freelancer",
      creatorEmail: to as string,
      clientName: inq.client_name,
      category: inq.category || "Enquiry",
      location: inq.location,
      message: String(inq.message || "").slice(0, 4000),
      inboxUrl: `${site}/inbox`,
    });
    await sendEmail({ to: admins, ...a });
  }
  return result;
}

/** New message in a brief thread → email the other side (if we have an address). */
export async function notifyThreadMessage(input: {
  to: string | null | undefined;
  fromName: string;
  preview: string;
  url: string;
}) {
  if (!input.to) return { ok: false, skipped: true };
  const subject = `${input.fromName} replied on ROLLR`;
  const text = `${input.fromName}: ${input.preview}\n\nReply: ${input.url}\n\n— ROLLR`;
  const html = emailShell({
    preheader: input.preview.slice(0, 90),
    eyebrow: "Enquiry messages",
    title: `${input.fromName} replied`,
    bodyHtml: `<p style="margin:0 0 12px">${input.preview
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")}</p>`,
    cta: { label: "Open thread", href: input.url },
  });
  return sendEmail({ to: input.to, subject, html, text });
}
