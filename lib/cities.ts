export const CITIES = [
  { slug: "mumbai", name: "Mumbai", state: "Maharashtra", country: "India" },
] as const;

export const cityNames = CITIES.map((city) => city.name).join(", ");
