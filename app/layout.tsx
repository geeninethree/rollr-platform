import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { ViewTransitions } from "next-view-transitions";
import { DemoBanner } from "@/components/layout/demo-banner";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { ChromeGate } from "@/components/layout/chrome-gate";
import "./globals.css";

// Archivo variable with the width axis (62–125) so one family covers
// condensed display headlines and normal-width body copy.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://rollrgigs.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ROLLR — Mumbai photographers, videographers & editors",
    template: "%s · ROLLR",
  },
  description:
    "Book Mumbai photographers, videographers and editors with 0% commission. List free in alpha · ₹299/mo when billing starts.",
  applicationName: "ROLLR",
  keywords: [
    "Mumbai photographer",
    "Mumbai videographer",
    "wedding photographer Mumbai",
    "video editor Mumbai",
    "zero commission",
    "ROLLR",
  ],
  authors: [{ name: "ROLLR" }],
  openGraph: {
    title: "ROLLR — Mumbai visual creators",
    description:
      "Zero commission. Direct after accept. List free in alpha.",
    locale: "en_IN",
    type: "website",
    siteName: "ROLLR",
    url: siteUrl,
    images: [
      {
        url: "/og.svg",
        width: 1200,
        height: 630,
        alt: "ROLLR — Mumbai photographers, videographers & editors",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ROLLR — Mumbai visual creators",
    description:
      "Zero-commission directory for Mumbai photographers, videographers and editors.",
    images: ["/og.svg"],
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0a",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ViewTransitions>
    <html lang="en" className="dark max-w-[100vw] overflow-x-clip">
      <body
        className={`${archivo.variable} ${jetbrains.variable} bg-noise flex min-h-screen max-w-[100vw] flex-col overflow-x-clip font-sans text-foreground antialiased`}
      >
        <div className="relative z-[1] flex min-h-screen min-w-0 flex-col">
          <DemoBanner />
          <ChromeGate>
            <Navbar />
          </ChromeGate>
          <main className="relative z-[1] min-w-0 flex-1 overflow-x-clip pb-tabbar md:pb-0">
            {children}
          </main>
          <ChromeGate>
            <Footer />
            <MobileTabBar />
          </ChromeGate>
        </div>
      </body>
    </html>
    </ViewTransitions>
  );
}
