import type { Inquiry } from "@/lib/types";

export const MESSAGE_MAX_LENGTH = 2000;
export const BRIEF_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export const CREATOR_BRIEFS_PER_HOUR = 20;
export const CONTACT_HINT = "They can see your WhatsApp number and message you only after they accept. Their number stays private";
export function briefHasExpired(createdAt: string, eventDate?: string, now = Date.now()) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(now);
  return Date.parse(createdAt) + BRIEF_LIFETIME_MS <= now || Boolean(eventDate && eventDate < today);
}

export type BriefSide = "client" | "creator";
export type BriefSummary = Omit<Inquiry, "client_whatsapp" | "client_email" | "client_verified" | "client_user_id" | "client_confirmed_at">;
export type BriefMessage = {
  id: string;
  sender: BriefSide;
  body: string;
  created_at: string;
};
export type BriefThread = {
  brief: BriefSummary;
  messages: BriefMessage[];
  creatorWhatsAppUrl?: string;
  review?: "verify" | "confirm" | "write" | "submitted";
};
