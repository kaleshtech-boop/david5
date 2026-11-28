import { createFileRoute } from "@tanstack/react-router";
import { Vehicles } from "@/components/factory/vehicles";
import { pageHead } from "@/lib/factory/data";
export const Route = createFileRoute("/_authenticated/vehicles")({
  head: () =>
    pageHead(
      "Vehicles & ANPR",
      "Review license plate captures, register unknown vehicles, and trace factory vehicle activity in FactoryGuard AI.",
    ),
  component: Vehicles,
});
