import { CITIES } from "@/lib/cities";
import { displayPriceForMode, formatPriceInr, hasService } from "@/lib/format";
import type { CreatorCardModel } from "@/lib/types";
import type { VerifiedReview } from "@/lib/showcase";

export function showcaseSchema(creator: CreatorCardModel, reviews: VerifiedReview[], url: string) {
  const price = displayPriceForMode(creator, hasService(creator, "shoot") ? "shoot" : "edit");
  const verified = reviews.filter((review) => review.verified && review.rating >= 1 && review.rating <= 5);
  const served = new Set(creator.cities.map((city) => city.trim().toLowerCase()));
  const areaServed = CITIES.filter((city) => served.has(city.slug) || served.has(city.name.toLowerCase()))
    .map((city) => ({
      "@type": "City",
      name: city.name,
      containedInPlace: {
        "@type": "State",
        name: city.state,
        containedInPlace: { "@type": "Country", name: city.country },
      },
    }));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${url}#person`,
        name: creator.full_name,
        url,
        image: creator.avatar_url || creator.cover_url,
      },
      {
        "@type": "ProfessionalService",
        "@id": `${url}#service`,
        name: creator.full_name,
        url,
        image: creator.cover_url,
        description: creator.tagline,
        founder: { "@id": `${url}#person` },
        areaServed,
        ...(price > 0 ? { priceRange: `Starts from ${formatPriceInr(price)}` } : {}),
        ...(verified.length > 0 && {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: verified.reduce((sum, review) => sum + review.rating, 0) / verified.length,
            reviewCount: verified.length,
            bestRating: 5,
            worstRating: 1,
          },
        }),
      },
    ],
  };
}
