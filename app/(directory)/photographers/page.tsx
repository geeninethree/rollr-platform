import { CategoryView } from "@/components/discover/category-view";

export const metadata = {
  title: "Photographers in Mumbai",
  description:
    "Mumbai photographers for weddings, nightlife, fashion, product and real estate. Browse the contact sheet, send a brief, 0% commission.",
};

export default function PhotographersPage() {
  return <CategoryView slug="photographers" />;
}
