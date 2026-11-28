import { createFileRoute } from "@tanstack/react-router";
import { People } from "@/components/factory/people";
import { pageHead } from "@/lib/factory/data";
export const Route = createFileRoute("/_authenticated/people")({
  head: () =>
    pageHead(
      "People & Attendance",
      "Manage worker profiles, unknown detections, attendance, and active shift hours in FactoryGuard AI.",
    ),
  component: People,
});
