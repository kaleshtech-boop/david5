import { createFileRoute } from "@tanstack/react-router";
import { Materials } from "@/components/factory/materials";
import { pageHead } from "@/lib/factory/data";
export const Route = createFileRoute("/_authenticated/materials")({
  head: () =>
    pageHead(
      "Materials & Counting",
      "Monitor brick and material counts, batch movements, vehicle loads, and shift reports in FactoryGuard AI.",
    ),
  component: Materials,
});
