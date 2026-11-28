import { createFileRoute } from "@tanstack/react-router";
import { SearchPlayback } from "@/components/factory/search-playback";
import { pageHead } from "@/lib/factory/data";
export const Route = createFileRoute("/_authenticated/playback")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () =>
    pageHead(
      "Search & Playback",
      "Follow worker cross-camera trails and review factory event captures in FactoryGuard AI.",
    ),
  component: PlaybackPage,
});
function PlaybackPage() {
  const { q } = Route.useSearch();
  return <SearchPlayback initialQuery={q ?? ""} />;
}
