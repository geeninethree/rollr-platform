/**
 * Public marketing copy for creator business tools.
 * Used on /tools (teaser), /list, guides — keep in sync with real routes.
 */

export type BusinessKitTool = {
  href: string;
  title: string;
  desc: string;
  /** One-line pitch for marketing cards */
  pitch: string;
  /** Needs signed-in creator to use */
  authRequired: boolean;
};

export const BUSINESS_KIT_TOOLS: BusinessKitTool[] = [
  {
    href: "/quotes",
    title: "Quotes",
    desc: "Estimates before the job",
    pitch: "List prices and GST. Share a link or save a PDF.",
    authRequired: true,
  },
  {
    href: "/bookings",
    title: "Booking confirmations",
    desc: "Date, package, deposit, terms",
    pitch: "Confirm the date with a deposit and share the booking terms.",
    authRequired: true,
  },
  {
    href: "/invoices",
    title: "Invoices",
    desc: "Bill clients, share link, mark paid",
    pitch: "Use details from enquiries · send payment reminders · get paid directly",
    authRequired: true,
  },
  {
    href: "/rate-cards",
    title: "Rate cards",
    desc: "A price list for your packages",
    pitch: "Share your package prices on Instagram or directly with clients.",
    authRequired: true,
  },
  {
    href: "/delivery",
    title: "Delivery notes",
    desc: "Checklist for sending finished work to clients",
    pitch: "Share finished photos, videos and download links.",
    authRequired: true,
  },
  {
    href: "/clients",
    title: "Client folder",
    desc: "All history per client",
    pitch: "Enquiries · quotes · bookings · invoices · delivery in one place",
    authRequired: true,
  },
  {
    href: "/earnings",
    title: "Earnings / GST",
    desc: "Year summary + CSV export",
    pitch: "See payments and GST. Download a spreadsheet for your records.",
    authRequired: true,
  },
  {
    href: "/inbox",
    title: "Inbox",
    desc: "Accept enquiries and message clients on WhatsApp",
    pitch: "Accept to message the client on WhatsApp. Your number stays private.",
    authRequired: true,
  },
];

export const BUSINESS_KIT_BULLETS = [
  "Quotes & estimates (shareable, printable)",
  "Booking confirmations (date, deposit, terms)",
  "Invoices + WhatsApp payment reminders",
  "Public rate cards for packages",
  "Delivery notes when you send finished work",
  "Client folder (full history per person)",
  "Year earnings / GST summary + CSV",
];
