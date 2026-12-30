import { contactSheetOgImage } from "@/lib/og";
import { LAUNCH_FREE, PLAN_COPY } from "@/lib/plans";
import { siteCoverage, siteDescription } from "@/lib/public-metadata";

export const runtime = "nodejs";
export const alt = `ROLLR — ${siteDescription}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return contactSheetOgImage("ROLLR", `${siteCoverage}.`, [PLAN_COPY.promise, PLAN_COPY.short, ...(!LAUNCH_FREE ? [`Then ${PLAN_COPY.prices.replaceAll("₹", "Rs ")}.`] : [])]);
}
