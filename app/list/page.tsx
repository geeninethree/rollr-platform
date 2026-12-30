import ListProfile from "./list-profile";
import { PLAN_COPY } from "@/lib/plans";
import { publicPageMetadata } from "@/lib/public-metadata";

export const metadata = publicPageMetadata(
  "/list",
  "List your work",
  `Show your work and get enquiries directly. ${PLAN_COPY.promise} ${PLAN_COPY.afterTrial}`,
);

export default function ListPage() {
  return <ListProfile />;
}
