import { useState } from "react";
import { Truck, Plus, ArrowRight, CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Metrics, SearchField, Pill, ExportButton, EmptyState, Playback } from "./common";
import { filterRecords, downloadCsv, localDate, localTime, type Vehicle, type Camera } from "@/lib/factory/data";
import { saveVehicle } from "@/lib/factory/factory.functions";

export function Vehicles() {
  const { vehicles, cameras, events, refresh } = useFactory();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All vehicles");
  const [register, setRegister] = useState(false);
  const [plate, setPlate] = useState("");
  const [detail, setDetail] = useState<Vehicle | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const filtered = filterRecords(vehicles, query, ["plate", "vendor", "type"]).filter((vehicle) => filter === "All vehicles" || vehicle.status === filter);
  const today = localDate(new Date().toISOString());
  const vehicleEvents = events.filter((event) => event.type === "vehicle");
  const registeredPlates = new Set(vehicles.map((vehicle) => vehicle.plate));
  const unknownPlates = [...new Set(vehicleEvents.map((event) => String(event.payload["plate"] ?? "")).filter((plate) => plate && !registeredPlates.has(plate)))];
  const captures = vehicleEvents.filter((event) => event.snapshotUrl).slice(0, 6);
  async function registerVehicle(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await saveVehicle({ data: { plate: String(data.get("plate")), type: String(data.get("type")), vendor: String(data.get("vendor")), purpose: String(data.get("purpose")) } });
      await refresh();
      setRegister(false);
      toast.success("Vehicle registration saved permanently");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "Vehicle could not be registered"); }
  }
  return <>
    <PageTitle title="Vehicles & ANPR" description="Real license-plate events and a permanent vehicle registry."><ExportButton onClick={() => downloadCsv("factory-vehicles", ["Plate", "Type", "Vendor", "Purpose", "Last event", "Visits", "Status"], filtered.map((vehicle) => [vehicle.plate, vehicle.type, vehicle.vendor, vehicle.purpose, vehicle.time, vehicle.visits, vehicle.status]))} /><Button onClick={() => { setPlate(""); setRegister(true); }}><Plus />Register vehicle</Button></PageTitle>
    <Metrics items={[
      { label: "Vehicle events today", value: String(vehicleEvents.filter((event) => localDate(event.occurredAt) === today).length), note: "Stored AI/NPR detections", icon: "vehicle" },
      { label: "Currently on site", value: String(vehicles.filter((vehicle) => vehicle.status === "On site" || vehicle.status === "Loading").length), note: "From saved vehicle status", icon: "vehicle", tone: "info" },
      { label: "Registered plates", value: String(vehicles.length), note: "Permanent registry", icon: "vehicle" },
      { label: "Unregistered plates", value: String(unknownPlates.length), note: "Detected but not registered", icon: "vehicle", tone: "warning" },
    ]} />
    {unknownPlates.length > 0 && <div className="flex flex-wrap gap-4 justify-between items-center border border-warning/25 bg-warning/5 rounded-md p-4 mb-6"><div className="flex gap-3 items-center"><CircleAlert size={20} className="text-warning" /><div className="text-xs"><span className="text-warning font-medium">Unregistered plate detected</span><p className="mt-1 text-muted-foreground font-mono">{unknownPlates[0]}</p></div></div><Button variant="outline" size="sm" onClick={() => { setPlate(unknownPlates[0] ?? ""); setRegister(true); }}>Register plate<ArrowRight /></Button></div>}
    <div className="toolbar flex justify-between gap-4"><SearchField value={query} onChange={setQuery} placeholder="Search plate or vendor..." /><select className="field w-40 text-xs" aria-label="Vehicle status" value={filter} onChange={(event) => setFilter(event.target.value)}>{["All vehicles", "Registered", "On site", "Loading", "Departed"].map((item) => <option key={item}>{item}</option>)}</select></div>
    <div className="table-wrap"><table className="data-table"><thead><tr>{["License plate", "Vehicle type", "Owner / vendor", "Last event", "Detections", "Status", "Activity"].map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{filtered.map((vehicle) => <tr key={vehicle.id}><td><span className="border border-border rounded bg-secondary px-2.5 py-1.5 font-mono font-medium text-xs">{vehicle.plate}</span></td><td>{vehicle.type}</td><td>{vehicle.vendor}<p className="text-[10px] text-muted-foreground mt-1">{vehicle.purpose}</p></td><td className="font-mono">{vehicle.time}</td><td>{vehicle.visits}</td><td><Pill tone={vehicle.status === "Departed" ? "info" : "success"}>{vehicle.status}</Pill></td><td><Button variant="ghost" size="sm" onClick={() => setDetail(vehicle)}>View log<ArrowRight size={12} /></Button></td></tr>)}</tbody></table>{!filtered.length && <EmptyState text="No vehicles match your filters." />}</div>
    <div className="mt-7"><h2 className="section-heading mb-4">Real plate captures</h2><div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{captures.map((event) => <div key={event.id} className="camera-tile"><div className="camera-picture"><img src={event.snapshotUrl} alt={event.title} /><div className="camera-overlay-bottom"><span className="camera-tag">{String(event.payload["plate"] ?? event.title)}</span></div></div><div className="p-3 flex items-center justify-between"><span className="text-xs">{localTime(event.occurredAt)}</span><Button variant="ghost" size="sm" onClick={() => setCamera(cameras.find((item) => item.id === event.cameraId) ?? null)}>Open camera<ArrowRight size={12} /></Button></div></div>)}{!captures.length && <EmptyState text="No vehicle snapshots stored yet." />}</div></div>
    <Dialog open={register} onOpenChange={setRegister}><DialogContent><DialogTitle>Register vehicle</DialogTitle><DialogDescription>Assign a real license plate to a known vendor</DialogDescription><form className="space-y-4" onSubmit={registerVehicle}><label className="block"><span className="field-label">License plate</span><input className="field font-mono" name="plate" required defaultValue={plate} /></label><label className="block"><span className="field-label">Owner / vendor name</span><input className="field" name="vendor" required /></label><label className="block"><span className="field-label">Vehicle type</span><select className="field" name="type"><option>Heavy truck</option><option>Mini truck</option><option>Tipper</option><option>Pickup</option><option>Car</option></select></label><label className="block"><span className="field-label">Visit purpose</span><input className="field" name="purpose" required /></label><Button type="submit" className="w-full"><Truck />Register vehicle</Button></form></DialogContent></Dialog>
    <Dialog open={Boolean(detail)} onOpenChange={(open) => { if (!open) setDetail(null); }}><DialogContent className="max-w-xl max-h-[90vh] overflow-auto"><DialogTitle>{detail?.plate} · Real activity log</DialogTitle><DialogDescription>{detail?.vendor}</DialogDescription>{vehicleEvents.filter((event) => event.vehicleId === detail?.id || event.payload["plate"] === detail?.plate).map((event) => <div className="timeline-item" key={event.id}><span className="text-[10px] font-mono text-muted-foreground">{localTime(event.occurredAt)} · {cameras.find((item) => item.id === event.cameraId)?.name ?? "Unknown camera"}</span><h3 className="text-sm mt-1 mb-3">{event.title}</h3>{event.snapshotUrl && <img className="timeline-image" src={event.snapshotUrl} alt={event.title} />}</div>)}{!vehicleEvents.some((event) => event.vehicleId === detail?.id || event.payload["plate"] === detail?.plate) && <EmptyState text="No detection events for this plate." />}</DialogContent></Dialog>
    <Playback camera={camera} onClose={() => setCamera(null)} />
  </>;
}
