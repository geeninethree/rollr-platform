import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import { DemoBanner } from "@/components/layout/demo-banner";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { RollrConcierge } from "@/components/layout/rollr-concierge";
import { ChromeGate } from "@/components/layout/chrome-gate";
import { siteOrigin } from "@/lib/site";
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

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: "ROLLR | Photographers, videographers & editors", template: "%s | ROLLR" },
  description: "Find photographers, videographers and editors. Browse portfolios and packages, and send an enquiry directly. 0% commission.",
  applicationName: "ROLLR",
  openGraph: { type: "website", siteName: "ROLLR", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
  robots: { index: true, follow: true },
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
    <html lang="en" className="dark max-w-[100vw] overflow-x-clip">
      <body
        className={`${archivo.variable} ${jetbrains.variable} flex min-h-screen max-w-[100vw] flex-col overflow-x-clip font-sans text-foreground antialiased`}
      >
        <div className="relative z-[1] flex min-h-screen min-w-0 flex-col">
          <a href="#main-content" className="sr-only z-[60] rounded-md bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
          <DemoBanner />
          <ChromeGate>
            <Navbar />
          </ChromeGate>
          <main id="main-content" tabIndex={-1} className="relative z-[1] min-w-0 flex-1 overflow-x-clip">
            {children}
          </main>
          <ChromeGate>
            <Footer />
            <MobileTabBar />
          </ChromeGate>
          <RollrConcierge />
        </div>
      </body>
    </html>
  );
}
