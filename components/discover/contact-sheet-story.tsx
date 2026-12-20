import { EditorialReveal } from "@/components/ui/editorial-reveal";
import { editorial } from "@/lib/motion";

const steps = [
  ["Browse the work", "Find a portfolio that fits what you have in mind."],
  ["Send a brief", "Share the date, budget and what you need."],
  ["Hear from the creator", "If they accept, they’ll message you on WhatsApp. Pay them directly."],
];

export function ContactSheetStory() {
  return (
    <section className="editorial-shell py-8" aria-labelledby="brief-steps">
      <div className="grid gap-4 border-y border-line py-6 lg:grid-cols-[1fr_3fr] lg:gap-8">
        <h2 id="brief-steps" className="text-2xl font-bold">From portfolio to brief</h2>
        <ol className="grid min-w-0 gap-4 sm:grid-cols-3 sm:gap-6">
          {steps.map(([title, body], index) => (
            <li key={title}>
              <EditorialReveal delay={index * editorial.stagger} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                <span aria-hidden className="editorial-meta pt-1 text-primary">0{index + 1}</span>
                <h3 className="font-bold">{title}</h3>
                <p className="col-start-2 text-sm text-paper-dim">{body}</p>
              </EditorialReveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
