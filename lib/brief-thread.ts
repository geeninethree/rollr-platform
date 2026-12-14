import type { Inquiry } from "@/lib/types";

export const MESSAGE_MAX_LENGTH = 2000;
export const CONTACT_HINT = "Phone numbers are shared after the photographer accepts";

export type BriefSide = "client" | "creator";
export type BriefSummary = Omit<Inquiry, "client_whatsapp" | "client_email">;
export type BriefMessage = {
  id: string;
  sender: BriefSide;
  body: string;
  created_at: string;
};
export type BriefThread = {
  brief: BriefSummary;
  messages: BriefMessage[];
  whatsappUrl?: string;
};
