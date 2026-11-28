import { useEffect, useState } from "react";
import { Search, ArrowRight, Users, Camera as CameraIcon, MapPin, Clock, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFactory } from "./context";
import { PageTitle, Pill, Playback, EmptyState } from "./common";
import { filterRecords, type Camera, type Worker } from "@/lib/factory/data";
export function SearchPlayback({ initialQuery }: { initialQuery: string }) {
  const { workers, cameras } = useFactory();
  const [query, setQuery] = useState(initialQuery);
  const [selected, setSelected] = useState<Worker | null>(null);
  const [playback, setPlayback] = useState<Camera | null>(null);
  const [date, setDate] = useState("2026-11-28");
  const [zone, setZone] = useState("All zones");
  const filtered = filterRecords(workers, query.replace(/^WRK-|^Worker #/i, ""), ["name", "id"]);
  useEffect(() => {
    setQuery(initialQuery);
    setSelected(
      initialQuery ? (filterRecords(workers, initialQuery, ["name", "id"])[0] ?? null) : null,
    );
  }, [initialQuery, workers]);
  const trail =
    selected && selected.checkIn && date === "2026-11-28"
      ? [
          { index: 0, time: selected.checkIn, title: "Checked in at Main Gate" },
          { index: 2, time: "08:14", title: "Entered Molding Yard" },
          { index: 1, time: "10:42", title: "Working in Kiln Area" },
          { index: 3, time: "12:08", title: "Seen near Loading Bay" },
          { index: 1, time: selected.lastSeen, title: "Last seen in Kiln Area" },
        ].filter((t) => zone === "All zones" || cameras[t.index]?.name === zone)
      : [];
  return (
    <>
      <PageTitle
        title="Search & playback"
        description="Follow the full story. Find people and trace activity across your facility."
      />
      <form
        className="flex flex-wrap gap-3 mt-7"
        onSubmit={(e) => {
          e.preventDefault();
          setSelected(filtered[0] ?? null);
        }}
      >
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-3 text-muted-foreground" size={17} />
          <input
            className="field pl-10 h-11"
            aria-label="Search worker name, ID, or tag"
            placeholder="Search worker name, ID, or tag..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(null);
            }}
          />
        </div>
        <input
          aria-label="Search date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="field h-11 w-40"
        />
        <select
          className="field h-11 w-40"
          aria-label="Trail camera filter"
          value={zone}
          onChange={(e) => setZone(e.target.value)}
        >
          {["All zones", ...cameras.map((c) => c.name)].map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
        <Button type="submit" className="h-11">
          <Search />
          Search
        </Button>
      </form>
      <div className="grid lg:grid-cols-[300px_1fr] gap-8 mt-8">
        <section>
          <h2 className="section-heading mb-4">
            <Users size={16} />
            {query ? "Search results" : "Worker profiles"}{" "}
            <span className="text-muted-foreground text-xs font-normal">({filtered.length})</span>
          </h2>
          <div className="space-y-2">
            {filtered.map((w) => (
              <Button
                key={w.id}
                variant={selected?.id === w.id ? "secondary" : "ghost"}
                className="w-full justify-start h-auto py-4 border border-border text-left"
                onClick={() => setSelected(w)}
              >
                <span className="size-9 rounded-full bg-muted flex items-center justify-center text-[11px] shrink-0">
                  {w.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </span>
                <span className="flex-1">
                  <span className="block text-xs">{w.name}</span>
                  <span className="block text-[10px] text-muted-foreground font-normal mt-1">
                    Worker #{w.id} · {w.role}
                  </span>
                </span>
                <ArrowRight size={13} />
              </Button>
            ))}
          </div>
          {!filtered.length && <EmptyState text="No matching worker profiles." />}
        </section>
        <section>
          {selected ? (
            <>
              <div className="flex items-center justify-between border-b border-border pb-5 mb-6">
                <div>
                  <h2 className="text-lg font-medium">{selected.name}</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Worker #{selected.id} · Cross-camera trail
                  </p>
                </div>
                <Pill tone={trail.length ? "success" : "info"}>{trail.length} detections</Pill>
              </div>
              <div className="flex gap-6 text-xs text-muted-foreground mb-8">
                <span className="flex gap-2">
                  <MapPin size={13} />
                  {new Set(trail.map((t) => t.index)).size} zones
                </span>
                <span className="flex gap-2">
                  <Clock size={13} />
                  {date}
                </span>
              </div>
              {trail.map((entry, i) => {
                const camera = cameras[entry.index];
                return (
                  <div className="timeline-item" key={i}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-primary">{entry.time}:08</span>
                      <Pill>
                        {i === 0 ? "Check-in" : i === trail.length - 1 ? "Last seen" : "Identified"}
                      </Pill>
                    </div>
                    <h3 className="text-sm mt-2">{entry.title}</h3>
                    <div className="text-[10px] text-muted-foreground mt-1 mb-3">
                      {camera?.id} · Confidence 98.{i + 1}%
                    </div>
                    <div className="flex gap-4 items-center">
                      <img
                        src={camera?.image}
                        alt={`${selected.name} sample event at ${camera?.name}`}
                        className="timeline-image"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPlayback(camera ?? null)}
                      >
                        <Play size={12} />
                        View event
                      </Button>
                    </div>
                  </div>
                );
              })}
              {!trail.length && (
                <EmptyState text="No detections for this worker, date, and zone." />
              )}
            </>
          ) : (
            <div className="min-h-96 flex flex-col items-center justify-center text-center border-l border-border">
              <div className="size-14 rounded-full bg-muted flex items-center justify-center mb-5">
                <CameraIcon className="text-primary" size={25} />
              </div>
              <h2 className="text-base font-medium">Cross-camera trail</h2>
              <p className="text-xs text-muted-foreground mt-2">No worker selected</p>
              <div className="flex gap-2 mt-6">
                <Pill tone="info">6 camera zones</Pill>
                <Pill>Event snapshots available</Pill>
              </div>
            </div>
          )}
        </section>
      </div>
      <Playback camera={playback} onClose={() => setPlayback(null)} />
    </>
  );
}
