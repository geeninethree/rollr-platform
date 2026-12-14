import type { Metadata } from "next";
import { HomeView } from "@/components/discover/home-view";
import { loadDirectory } from "@/lib/public-directory";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "ROLLR", locale: "en_IN", url: "/", images: ["/og.svg"] },
};

export default async function HomePage() {
  const { creators } = await loadDirectory();
  return <HomeView creators={creators} />;
}
