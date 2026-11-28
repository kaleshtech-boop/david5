import { createFileRoute } from "@tanstack/react-router";
import { LiveWall } from "@/components/factory/live-wall";
import { pageHead } from "@/lib/factory/data";
export const Route = createFileRoute("/_authenticated/")({
  head: () =>
    pageHead(
      "Live Camera Wall",
      "Monitor factory zones, camera status, people, vehicles, and brick production in FactoryGuard AI.",
    ),
  component: LiveWall,
});
