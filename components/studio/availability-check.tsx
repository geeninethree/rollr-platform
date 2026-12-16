"use client";

import { useState } from "react";
import { BusyCalendar } from "@/components/availability/busy-calendar";
import { Button } from "@/components/ui/button";
import { addDays, isoDay, needsAvailabilityCheck, shortDay } from "@/lib/busy-dates";

export function AvailabilityCheck({ busyDates, confirmedAt, saving, onSave }: {
  busyDates: string[];
  confirmedAt?: string | null;
  saving: boolean;
  onSave: (days?: string[]) => Promise<"saved" | "changed" | "error">;
}) {
  const [days, setDays] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const today = new Date();
  const due = needsAvailabilityCheck(confirmedAt, today);
  const from = isoDay(today);
  const through = isoDay(addDays(today, 6));
  const booked = busyDates.filter((day) => day >= from && day <= through).sort();

  async function save(next?: string[]) {
    setError("");
    const result = await onSave(next);
    if (result !== "error") setDays(null);
    if (result === "changed") setError("Your calendar changed. Check the updated dates and try again.");
    if (result === "error") setError("Couldn’t save your availability. Try again.");
  }

  return (
    <section aria-labelledby="availability-check-title" className="space-y-3 rounded-xl border border-line p-4 sm:p-5">
      <h2 id="availability-check-title" className="text-lg">
        {days ? "Mark your booked dates" : due ? "Still free on these days?" : "Availability"}
      </h2>
      {days ? (
        <fieldset disabled={saving} className="min-w-0 max-w-md space-y-2">
          <legend className="mb-2 text-sm text-paper-dim">Tap to mark or clear a booked date.</legend>
          <BusyCalendar value={days} onChange={setDays} />
        </fieldset>
      ) : due ? (
        <p className="text-sm text-paper-dim">
          <span className="font-mono">{shortDay(from)} – {shortDay(through)}</span>
          {" · "}{booked.length ? <>Booked <span className="font-mono">{booked.map(shortDay).join(" · ")}</span></> : "No dates marked booked"}
        </p>
      ) : <p role="status" className="text-sm text-paper-dim">Confirmed today.</p>}
      {error && <p role="alert" className="text-sm text-paper">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {days ? (
          <>
            <Button disabled={saving} onClick={() => void save(days)}>Save dates</Button>
            <Button variant="outline" disabled={saving} onClick={() => setDays(null)}>Cancel</Button>
          </>
        ) : (
          <>
            {due && <Button disabled={saving} onClick={() => void save()}>Confirm availability</Button>}
            <Button variant="outline" disabled={saving} onClick={() => setDays(busyDates)}>
              {due ? "Mark booked dates" : "Edit booked dates"}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
