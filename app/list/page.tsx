import ListProfile from "./list-profile";
import { PLAN_COPY } from "@/lib/plans";
import { publicPageMetadata } from "@/lib/public-metadata";

export const metadata = publicPageMetadata(
  "/list",
  "List your work",
  `Show your work and get enquiries directly. Zero commission. ${PLAN_COPY.short}`,
);

export default function ListPage() {
  return <ListProfile />;
}
