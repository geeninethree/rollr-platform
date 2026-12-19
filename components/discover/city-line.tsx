import { CITIES } from "@/lib/cities";
import { EditorialReveal } from "@/components/ui/editorial-reveal";

export function CityLine() {
  return (
    <EditorialReveal className="editorial-shell">
      <div className="flex items-center justify-between gap-4 border-y border-line py-4 editorial-meta">
        <span>{CITIES.map((city) => city.name).join(" & ")}</span>
        <span className="text-primary">0% commission</span>
      </div>
    </EditorialReveal>
  );
}
