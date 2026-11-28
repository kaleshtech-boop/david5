import { useState } from "react";
import { Truck, Plus, ArrowRight, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFactory } from "./context";
import {
  PageTitle,
  Metrics,
  SearchField,
  Pill,
  ExportButton,
  EmptyState,
  Playback,
} from "./common";
import { filterRecords, downloadCsv, type Vehicle, type Camera } from "@/lib/factory/data";
export function Vehicles() {
  const { vehicles, setVehicles, cameras } = useFactory();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All vehicles");
  const [register, setRegister] = useState(false);
  const [plate, setPlate] = useState("");
  const [detail, setDetail] = useState<Vehicle | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [error, setError] = useState("");
  const filtered = filterRecords(vehicles, query, ["plate", "vendor", "type"]).filter(
    (v) => filter === "All vehicles" || v.status === filter,
  );
  return (
    <>
      <PageTitle
        title="Vehicles & ANPR"
        description="Every plate recognized. Every visit accounted for."
      >
        <ExportButton
          onClick={() =>
            downloadCsv(
              "factory-vehicles",
              ["Plate", "Type", "Vendor", "Purpose", "Arrival", "Visits", "Status"],
              filtered.map((v) => [
                v.plate,
                v.type,
                v.vendor,
                v.purpose,
                v.time,
                v.visits,
                v.status,
              ]),
            )
          }
        />
        <Button
          onClick={() => {
            setPlate("");
            setError("");
            setRegister(true);
          }}
        >
          <Plus />
          Register vehicle
        </Button>
      </PageTitle>
      <Metrics
        items={[
          {
            label: "Vehicles today",
            value: "18",
            note: "12 inbound · 6 outbound",
            icon: "vehicle",
          },
          {
            label: "Currently on site",
            value: "02",
            note: "1 vehicle loading",
            icon: "vehicle",
            tone: "info",
          },
          {
            label: "Registered plates",
            value: String(vehicles.filter((v) => v.status !== "Unknown").length + 124),
            note: "Recognized vendor vehicles",
            icon: "vehicle",
          },
          {
            label: "Unknown vehicles",
            value: String(vehicles.filter((v) => v.status === "Unknown").length).padStart(2, "0"),
            note: "Registration required",
            icon: "vehicle",
            tone: "warning",
          },
        ]}
      />
      {vehicles.some((v) => v.status === "Unknown") && (
        <div className="flex flex-wrap gap-4 justify-between items-center border border-warning/25 bg-warning/5 rounded-md p-4 mb-6">
          <div className="flex gap-3 items-center">
            <CircleAlert size={20} className="text-warning" />
            <div className="text-xs">
              <span className="text-warning font-medium">Unknown vehicle detected</span>
              <p className="mt-1 text-muted-foreground">TN 30 BK 7712 · Main Gate · 14:24:42</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setPlate("TN 30 BK 7712");
              setError("");
              setRegister(true);
            }}
          >
            Register plate
            <ArrowRight />
          </Button>
        </div>
      )}
      <div className="toolbar flex justify-between gap-4">
        <SearchField value={query} onChange={setQuery} placeholder="Search plate or vendor..." />
        <select
          className="field w-40 text-xs"
          aria-label="Vehicle status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {["All vehicles", "On site", "Loading", "Unknown", "Departed"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {[
                "License plate",
                "Vehicle type",
                "Owner / vendor",
                "Arrival",
                "Visits",
                "Status",
                "Activity",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((v) => (
              <tr key={v.plate}>
                <td>
                  <span className="border border-border rounded bg-secondary px-2.5 py-1.5 font-mono font-medium text-xs">
                    {v.plate}
                  </span>
                </td>
                <td>{v.type}</td>
                <td className={v.status === "Unknown" ? "text-warning" : ""}>
                  {v.vendor}
                  <p className="text-[10px] text-muted-foreground mt-1">{v.purpose}</p>
                </td>
                <td className="font-mono">{v.time}</td>
                <td>
                  {v.visits} <span className="text-muted-foreground text-[10px]">visits</span>
                </td>
                <td>
                  <Pill
                    tone={
                      v.status === "Unknown"
                        ? "warning"
                        : v.status === "Departed"
                          ? "info"
                          : "success"
                    }
                  >
                    {v.status}
                  </Pill>
                </td>
                <td>
                  <Button variant="ghost" size="sm" onClick={() => setDetail(v)}>
                    View log
                    <ArrowRight size={12} />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && <EmptyState text="No vehicles match your filters." />}
      </div>
      <div className="mt-7">
        <h2 className="section-heading mb-4">Recent plate captures</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {vehicles.slice(0, 3).map((v, i) => (
            <div key={v.plate} className="camera-tile">
              <div className="camera-picture">
                <img src={cameras[i === 1 ? 3 : 0]?.image} alt={`${v.plate} sample capture`} />
                <div className="detection-box truck" />
                <div className="camera-overlay-bottom">
                  <span className="camera-tag">{v.plate}</span>
                </div>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-xs">{v.time} · Main Gate</span>
                <Button variant="ghost" size="sm" onClick={() => setDetail(v)}>
                  Review
                  <ArrowRight size={12} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Dialog open={register} onOpenChange={setRegister}>
        <DialogContent>
          <DialogTitle>Register vehicle</DialogTitle>
          <DialogDescription>Assign a license plate to a known vendor</DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const p = String(d.get("plate")).toUpperCase().trim();
              const existing = vehicles.find((v) => v.plate === p);
              if (existing && existing.status !== "Unknown") {
                setError("This plate is already registered.");
                return;
              }
              const next: Vehicle = {
                plate: p,
                type: String(d.get("type")),
                vendor: String(d.get("vendor")),
                purpose: String(d.get("purpose")),
                time: existing?.time ?? "14:32",
                visits: existing?.visits ?? 0,
                status: "On site",
              };
              setVehicles((list) =>
                existing ? list.map((v) => (v.plate === p ? next : v)) : [next, ...list],
              );
              setRegister(false);
              toast.success("Vehicle registered in demo directory");
            }}
          >
            <label className="block">
              <span className="field-label">License plate</span>
              <input
                className="field font-mono"
                name="plate"
                required
                defaultValue={plate}
                placeholder="TN 30 BK 7712"
              />
            </label>
            <label className="block">
              <span className="field-label">Owner / vendor name</span>
              <input className="field" name="vendor" required placeholder="Transport company" />
            </label>
            <label className="block">
              <span className="field-label">Vehicle type</span>
              <select className="field" name="type">
                <option>Heavy truck</option>
                <option>Mini truck</option>
                <option>Tipper</option>
                <option>Pickup</option>
                <option>Car</option>
              </select>
            </label>
            <label className="block">
              <span className="field-label">Visit purpose</span>
              <input
                className="field"
                name="purpose"
                required
                placeholder="e.g. Brick collection"
              />
            </label>
            {error && <p className="text-xs text-destructive">{error}</p>}
            <Button type="submit" className="w-full">
              <Truck />
              Register vehicle
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <DialogContent className="max-w-xl max-h-[90vh] overflow-auto">
          <DialogTitle>{detail?.plate} · Activity log</DialogTitle>
          <DialogDescription>
            {detail?.vendor} · {detail?.visits} lifetime visits
          </DialogDescription>
          {["Arrival at Main Gate", "Moved to Loading Bay", "Brick loading in progress"].map(
            (title, i) => (
              <div className="timeline-item" key={title}>
                <span className="text-[10px] font-mono text-muted-foreground">
                  {detail?.time} · {i === 0 ? "Main Gate" : "Loading Bay"}
                </span>
                <h3 className="text-sm mt-1 mb-3">{title}</h3>
                <div className="flex gap-4 items-center">
                  <img
                    className="timeline-image"
                    src={cameras[i === 0 ? 0 : 3]?.image}
                    alt={title}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setDetail(null);
                      setCamera(cameras[i === 0 ? 0 : 3] ?? null);
                    }}
                  >
                    View capture
                    <ArrowRight />
                  </Button>
                </div>
              </div>
            ),
          )}
        </DialogContent>
      </Dialog>
      <Playback camera={camera} onClose={() => setCamera(null)} />
    </>
  );
}
