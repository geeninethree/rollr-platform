import { contactSheetOgImage } from "@/lib/og";
import { cityNames } from "@/lib/cities";

export const runtime = "nodejs";
export const alt = "ROLLR videographers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image() {
  return contactSheetOgImage("Videographers", cityNames, "Browse portfolios. Send an enquiry. 0% commission.");
}
