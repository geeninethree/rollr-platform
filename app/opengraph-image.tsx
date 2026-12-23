import { contactSheetOgImage } from "@/lib/og";
import { siteCoverage, siteDescription } from "@/lib/public-metadata";

export const runtime = "nodejs";
export const alt = `ROLLR — ${siteDescription}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return contactSheetOgImage("ROLLR", `${siteCoverage}.`, "No middlemen, zero commission.");
}
