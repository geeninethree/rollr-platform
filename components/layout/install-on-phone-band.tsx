import Link from "next/link";
import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Home / directory callout — how to put ROLLR on the home screen. */
export function InstallOnPhoneBand() {
  return (
    <section className="grid gap-4 border-y border-line bg-card px-5 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
      <div className="flex min-w-0 gap-3">
        <span className="pt-1 text-primary">
          <Smartphone className="h-5 w-5" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="font-condensed text-2xl font-extrabold uppercase leading-none text-paper">
            Use ROLLR like an app on your phone
          </p>
          <p className="text-base leading-relaxed text-paper-dim">
            Add to Home Screen on iPhone (Safari) or Android (Chrome) — no App
            Store download. One tap to inbox, enquiries, and tools.
          </p>
        </div>
      </div>
      <Button asChild variant="outline" className="w-full shrink-0 sm:w-auto">
        <Link href="/install">See steps →</Link>
      </Button>
    </section>
  );
}
