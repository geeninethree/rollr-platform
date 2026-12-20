import type { Invoice } from "@/lib/invoices";
import { formatInvoiceMoney } from "@/lib/invoices";
import { cn } from "@/lib/utils";

type InvoiceDocumentProps = {
  invoice: Invoice;
  className?: string;
};

/** Printable invoice layout — use with window.print() / Save as PDF */
export function InvoiceDocument({ invoice, className }: InvoiceDocumentProps) {
  return (
    <div
      className={cn(
        "mx-auto max-w-[720px] bg-card text-paper print:bg-white print:text-ink",
        className
      )}
    >
      <div className="border border-line print:border-paper-dim break-words p-4 sm:p-10 print:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line print:border-paper-dim pb-6">
          <div>
            <p
              className="text-lg font-semibold tracking-[0.2em]"
              style={{ letterSpacing: "0.18em" }}
            >
              R<span className="text-primary print:text-ink">◎</span>LLR
            </p>
            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-paper-dim print:text-ink">
              Creator invoice
            </p>
          </div>
          <div className="text-right text-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
              Invoice
            </p>
            <p className="mt-1 font-mono text-xl font-semibold">
              {invoice.invoice_number}
            </p>
            <p className="mt-2 text-sm text-paper-dim print:text-ink">
              Issued {invoice.issue_date}
              {invoice.due_date ? ` · Due ${invoice.due_date}` : ""}
            </p>
            <p className="mt-1 font-mono text-xs font-medium uppercase tracking-wide text-primary print:text-ink">
              {invoice.status}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
              From
            </p>
            <p className="mt-2 text-sm font-semibold">{invoice.seller_name}</p>
            {invoice.seller_email && (
              <p className="text-sm text-paper-dim print:text-ink">{invoice.seller_email}</p>
            )}
            {invoice.seller_phone && (
              <p className="text-sm text-paper-dim print:text-ink">{invoice.seller_phone}</p>
            )}
            {invoice.seller_gstin && (
              <p className="text-sm text-paper-dim print:text-ink">
                GSTIN {invoice.seller_gstin}
              </p>
            )}
            {invoice.seller_address && (
              <p className="mt-1 text-sm text-paper-dim print:text-ink">
                {invoice.seller_address}
              </p>
            )}
          </div>
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-paper-dim print:text-ink">
              Bill to
            </p>
            <p className="mt-2 text-sm font-semibold">{invoice.client_name}</p>
            {invoice.client_email && (
              <p className="text-sm text-paper-dim print:text-ink">{invoice.client_email}</p>
            )}
            {invoice.client_phone && (
              <p className="text-sm text-paper-dim print:text-ink">{invoice.client_phone}</p>
            )}
            {invoice.client_address && (
              <p className="mt-1 text-sm text-paper-dim print:text-ink">
                {invoice.client_address}
              </p>
            )}
          </div>
        </div>

        <table className="mt-10 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line print:border-paper-dim font-mono text-xs uppercase tracking-wide text-paper-dim print:text-ink">
              <th className="py-2 pr-2 font-semibold">Description</th>
              <th className="py-2 px-2 font-semibold text-right">Qty</th>
              <th className="py-2 px-2 font-semibold text-right">Rate</th>
              <th className="py-2 pl-2 font-semibold text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.line_items.map((li, i) => (
              <tr key={i} className="border-b border-line print:border-paper-dim">
                <td className="py-3 pr-2 text-paper print:text-ink">{li.description}</td>
                <td className="py-3 px-2 text-right font-mono tabular-nums text-paper-dim print:text-ink">
                  {li.quantity}
                </td>
                <td className="py-3 px-2 text-right font-mono tabular-nums text-paper-dim print:text-ink">
                  {formatInvoiceMoney(li.unit_amount)}
                </td>
                <td className="py-3 pl-2 text-right font-medium font-mono tabular-nums">
                  {formatInvoiceMoney(li.quantity * li.unit_amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-paper-dim print:text-ink">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatInvoiceMoney(invoice.subtotal)}
              </span>
            </div>
            {invoice.gst_percent > 0 && (
              <div className="flex justify-between text-paper-dim print:text-ink">
                <span>GST ({invoice.gst_percent}%)</span>
                <span className="font-mono tabular-nums">
                  {formatInvoiceMoney(invoice.gst_amount)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-line print:border-paper-dim pt-2 text-base font-semibold">
              <span>Total</span>
              <span className="font-mono tabular-nums text-primary print:text-ink">
                {formatInvoiceMoney(invoice.total)}
              </span>
            </div>
          </div>
        </div>

        {(invoice.payment_note || invoice.notes) && (
          <div className="mt-8 space-y-3 border-t border-line print:border-paper-dim pt-6 text-sm text-paper-dim print:text-ink">
            {invoice.payment_note && (
              <p>
                <span className="font-semibold text-paper print:text-ink">Payment: </span>
                {invoice.payment_note}
              </p>
            )}
            {invoice.notes && (
              <p>
                <span className="font-semibold text-paper print:text-ink">Notes: </span>
                {invoice.notes}
              </p>
            )}
          </div>
        )}

        <p className="mt-10 text-sm leading-relaxed text-paper-dim print:text-ink">
          This invoice is issued by the creator above. ROLLR is a directory
          platform and is not a party to this engagement, does not collect
          payment, and is not responsible for tax compliance. Verify bank/UPI
          details with the creator directly.
        </p>
      </div>
    </div>
  );
}
