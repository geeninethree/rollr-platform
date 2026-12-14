import type { Inquiry } from "@/lib/types";

export const INQUIRIES_CHANGED = "rollr:inquiries-changed";

export async function fetchMyInquiries(): Promise<{
  items: Inquiry[];
  listingIds: string[];
  hasCreatorPhone: boolean;
  needsVerification?: boolean;
  error?: string;
}> {
  const empty = { items: [], listingIds: [], hasCreatorPhone: false };
  try {
    const response = await fetch("/api/briefs?as=creator", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      return { ...empty, error: data.error, needsVerification: response.status === 401 };
    }
    return {
      items: (data.briefs as Inquiry[]).map((brief) => ({ ...brief, client_whatsapp: brief.client_whatsapp ?? "" })),
      listingIds: data.listingIds,
      hasCreatorPhone: data.hasCreatorPhone === true,
    };
  } catch {
    return { ...empty, error: "Couldn’t load your inbox. Try again." };
  }
}
