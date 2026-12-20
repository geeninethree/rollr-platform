import { DEFAULT_SPLIT, splitInWords } from "@/lib/payment-split";
import type { Booking } from "@/lib/bookings";
import { formatBookingMoney } from "@/lib/bookings";
import { PrintDocShell } from "@/components/docs/print-shell";

export function BookingDocument({ booking }: { booking: Booking }) {
  return (
    <PrintDocShell
      kicker="Booking confirmation"
      number={booking.booking_number}
      dateLine={`Issued ${booking.issue_date}`}
      status={booking.status}
    >
      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
            Freelancer
          </p>
          <p className="mt-2 text-sm font-semibold">{booking.creator_name}</p>
          {booking.creator_email && (
            <p className="text-sm text-paper-dim print:text-ink">{booking.creator_email}</p>
          )}
          {booking.creator_phone && (
            <p className="text-sm text-paper-dim print:text-ink">{booking.creator_phone}</p>
          )}
        </div>
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
            Client
          </p>
          <p className="mt-2 text-sm font-semibold">{booking.client_name}</p>
          {booking.client_email && (
            <p className="text-sm text-paper-dim print:text-ink">{booking.client_email}</p>
          )}
          {booking.client_phone && (
            <p className="text-sm text-paper-dim print:text-ink">{booking.client_phone}</p>
          )}
        </div>
      </div>

      <div className="mt-8 border-y border-line print:border-paper-dim bg-ink print:bg-white p-5">
        <p className="text-base font-semibold">{booking.package_title}</p>
        {booking.package_description && (
          <p className="mt-2 text-sm text-paper-dim print:text-ink">
            {booking.package_description}
          </p>
        )}
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {booking.event_date && (
            <div>
              <dt className="font-mono text-xs uppercase text-paper-dim print:text-ink">Date</dt>
              <dd className="font-medium">
                {booking.event_date}
                {booking.event_time ? ` · ${booking.event_time}` : ""}
              </dd>
            </div>
          )}
          {booking.location && (
            <div>
              <dt className="font-mono text-xs uppercase text-paper-dim print:text-ink">Location</dt>
              <dd className="font-medium">{booking.location}</dd>
            </div>
          )}
          <div>
            <dt className="font-mono text-xs uppercase text-paper-dim print:text-ink">Deposit</dt>
            <dd className="font-medium font-mono tabular-nums text-primary print:text-ink">
              {formatBookingMoney(booking.deposit_amount)}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase text-paper-dim print:text-ink">Total</dt>
            <dd className="font-medium font-mono tabular-nums">
              {formatBookingMoney(booking.total_amount)}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-8 border-t border-line print:border-paper-dim pt-6">
        <p className="font-mono text-xs font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
          Payment plan
        </p>
        <p className="mt-2 text-sm leading-relaxed text-paper print:text-ink">
          {splitInWords(booking.total_amount, booking.payment_split?.length ? booking.payment_split : DEFAULT_SPLIT)}
        </p>
      </div>

      {booking.terms && (
        <div className="mt-8 border-t border-line print:border-paper-dim pt-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
            Terms
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-paper-dim print:text-ink">
            {booking.terms}
          </p>
        </div>
      )}

      {booking.notes && (
        <p className="mt-6 text-sm text-paper-dim print:text-ink">
          <span className="font-semibold text-paper print:text-ink">Notes: </span>
          {booking.notes}
        </p>
      )}
    </PrintDocShell>
  );
}
