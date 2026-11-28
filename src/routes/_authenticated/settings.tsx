import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/components/factory/settings";
import { pageHead } from "@/lib/factory/data";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () =>
    pageHead(
      "Storage & System Settings",
      "Configure recording destinations, retention policies, and external edge bridge settings in FactoryGuard AI.",
    ),
  component: Settings,
});
