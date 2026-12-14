import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site";

export const dynamic = "force-static";

// Paths in app/(private), plus reserved onboarding and dashboard prefixes.
const privateRoutes = [
  "admin", "auth", "b", "bookings", "clients", "d", "dashboard", "delivery",
  "earnings", "i", "inbox", "invoices", "login", "my-briefs", "onboarding",
  "q", "quotes", "r", "rate-cards", "review", "s", "setup", "signup", "start",
  "studio", "tools",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", ...privateRoutes.flatMap((route) => [`/${route}$`, `/${route}/`, `/${route}?`])],
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
