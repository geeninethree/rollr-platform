import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Use ROLLR on your phone",
  description:
    "Add ROLLR to your iPhone or Android home screen — no App Store download.",
};

const iphoneSteps = [
  {
    title: "Open in Safari",
    body: "Use Safari (not Chrome or Instagram’s in-app browser). Paste your ROLLR link and load the site.",
  },
  {
    title: "Tap Share",
    body: "The square-with-arrow icon at the bottom of Safari (or top on some iPads).",
  },
  {
    title: "Add to Home Screen",
    body: "Scroll the share sheet and tap “Add to Home Screen”. Name it ROLLR → Add.",
  },
  {
    title: "Open from your home screen",
    body: "The icon works like a shortcut to the full site — inbox, enquiries, and tools on the go.",
  },
];

const androidSteps = [
  {
    title: "Open in Chrome",
    body: "Use Chrome (or your default browser). Open the ROLLR website.",
  },
  {
    title: "Open the menu",
    body: "Tap the three dots ⋮ in the top-right corner.",
  },
  {
    title: "Add to Home screen",
    body: "Choose “Add to Home screen” or “Install app” if you see it. Confirm.",
  },
  {
    title: "Launch from the icon",
    body: "Same ROLLR experience — no Play Store install required.",
  },
];

const platforms = [
  { name: "iPhone", browser: "Safari only", steps: iphoneSteps, note: "If Add to Home Screen is missing, open the link in Safari first." },
  { name: "Android", browser: "Chrome recommended", steps: androidSteps, note: "Menu labels vary by phone brand. Look for Home screen or Install." },
];

export default function InstallPage() {
  return (
    <div className="editorial-shell">
      <header className="editorial-spread grid gap-5 border-b border-line lg:grid-cols-[7fr_5fr] lg:items-end">
        <div>
          <p className="editorial-meta mb-3 uppercase text-primary">Mobile</p>
          <h1 className="editorial-title text-balance">Use ROLLR on your phone</h1>
        </div>
        <p className="max-w-[42ch] text-lg leading-relaxed text-paper-dim">
          Add ROLLR to your home screen for one-tap access to enquiries, inbox and tools.
          Open it in your browser without an App Store or Play Store download.
        </p>
      </header>

      <div className="grid border-b border-line md:grid-cols-2 md:divide-x md:divide-line">
        {platforms.map(({ name, browser, steps, note }) => (
          <section key={name} className="min-w-0 py-7 first:border-b first:border-line md:px-7 md:first:border-b-0">
            <header className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-3xl">{name}</h2>
              <p className="text-paper-dim">{browser}</p>
            </header>
            <ol className="divide-y divide-line border-y border-line">
              {steps.map(({ title, body }, index) => (
                <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-4">
                  <span aria-hidden className="editorial-meta pt-1 text-primary">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-xl leading-none">{title}</h3>
                    <p className="mt-2 text-paper-dim">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-paper-dim">{note}</p>
          </section>
        ))}
      </div>

      <section className="editorial-spread grid gap-6 lg:grid-cols-[4fr_8fr]">
        <h2 className="editorial-title">What you get</h2>
        <div>
          <ul className="divide-y divide-line border-y border-line text-paper-dim [&_li]:py-3">
            <li>One-tap access to browse, enquiries, inbox and tools</li>
            <li>Use the same account on desktop and phone</li>
            <li>Updates are available as soon as you open the site</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild><Link href="/">Browse work</Link></Button>
            <Button asChild variant="outline"><Link href="/start">List your work</Link></Button>
            <Button asChild variant="ghost"><Link href="/guides/clients">Client guide</Link></Button>
          </div>
        </div>
      </section>
    </div>
  );
}
