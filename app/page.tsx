import { HomeView } from "@/components/discover/home-view";
import { loadDirectory } from "@/lib/public-directory";
import { publicPageMetadata, siteDescription, siteTitle } from "@/lib/public-metadata";

export const metadata = {
  ...publicPageMetadata("/", siteTitle, siteDescription),
  title: { absolute: siteTitle },
};

export default async function HomePage() {
  const { creators } = await loadDirectory();
  return <HomeView creators={creators} />;
}
