import { useState } from "react";
import { Boxes, ArrowUpRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Metrics, Pill, ExportButton, Playback, EmptyState } from "./common";
import { downloadCsv, localDate, type Camera } from "@/lib/factory/data";
import { saveMaterialEvent } from "@/lib/factory/factory.functions";

export function Materials() {
  const { cameras, materials, refresh } = useFactory();
  const today = localDate(new Date().toISOString());
  const [material, setMaterial] = useState("All materials");
  const [zone, setZone] = useState("All zones");
  const [shift, setShift] = useState("All shifts");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [record, setRecord] = useState(false);
  const filtered = materials.filter((event) => (material === "All materials" || event.material === material) && (zone === "All zones" || event.zone === zone) && (shift === "All shifts" || event.shift === shift) && event.date >= from && event.date <= to);
  const todays = materials.filter((event) => event.date === today);
  const bricks = todays.filter((event) => event.material.toLowerCase() === "bricks").reduce((sum, event) => sum + event.quantity, 0);
  const produced = todays.filter((event) => event.material.toLowerCase() === "bricks" && event.activity === "Produced").reduce((sum, event) => sum + event.quantity, 0);
  const pallets = todays.filter((event) => event.material.toLowerCase() === "pallets").reduce((sum, event) => sum + event.quantity, 0);
  const hourly = Array.from({ length: 12 }, (_, index) => todays.filter((event) => Number(event.time.split(":")[0]) === index + 6 && event.material.toLowerCase() === "bricks").reduce((sum, event) => sum + event.quantity, 0));
  const maxHourly = Math.max(...hourly, 1);
  const zoneNames = [...new Set(materials.map((event) => event.zone))];
  const zoneTotals = zoneNames.map((name) => ({ name, total: materials.filter((event) => event.zone === name).reduce((sum, event) => sum + event.quantity, 0) }));
  const maxZone = Math.max(...zoneTotals.map((item) => item.total), 1);
  async function recordMovement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      await saveMaterialEvent({ data: { batch: String(data.get("batch")), material: String(data.get("material")), quantity: Number(data.get("quantity")), unit: String(data.get("unit")), cameraId: String(data.get("cameraId")) === "none" ? null : String(data.get("cameraId")), activity: String(data.get("activity")), shift: String(data.get("shift")) as "Day" | "Night" } });
      await refresh();
      setRecord(false);
      toast.success("Material movement saved permanently");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "Movement could not be saved"); }
  }
  return <>
    <PageTitle title="Materials & counting" description="Real material movements from saved AI counts and manual batch records."><ExportButton onClick={() => downloadCsv("factory-material-report", ["Batch", "Material", "Quantity", "Unit", "Vehicle", "Zone", "Activity", "Date", "Time", "Shift"], filtered.map((event) => [event.batch, event.material, event.quantity, event.unit, event.vehicle, event.zone, event.activity, event.date, event.time, event.shift]))} /><Button onClick={() => setRecord(true)}><Plus />Record movement</Button></PageTitle>
    <Metrics items={[
      { label: "Bricks recorded today", value: bricks.toLocaleString(), note: `${todays.length} saved movements`, icon: "material", tone: "warning" },
      { label: "Bricks produced", value: produced.toLocaleString(), note: "Recorded production only", icon: "material" },
      { label: "Pallets recorded", value: pallets.toLocaleString(), note: "All saved activities", icon: "vehicle", tone: "info" },
      { label: "Material events", value: String(materials.length), note: "Permanent backend records", icon: "camera" },
    ]} />
    <div className="grid md:grid-cols-[2fr_1fr] gap-7 mb-7"><section className="border-t border-border pt-5"><div className="flex justify-between"><h2 className="section-heading"><Boxes size={16} className="text-primary" />Brick movement · செங்கல்</h2><span className="subtle-label">Today · Hourly</span></div><div className="chart-bars">{hourly.map((value, index) => <div key={index} className="chart-bar" style={{ height: `${Math.max(2, value / maxHourly * 100)}%` }} title={`${index + 6}:00 — ${value} bricks`} />)}</div><div className="flex justify-between font-mono text-[9px] text-muted-foreground mt-2"><span>06:00</span><span>09:00</span><span>12:00</span><span>15:00</span><span>18:00</span></div></section>
      <section className="border-t border-border pt-5"><h2 className="section-heading mb-6">Movement by zone</h2>{zoneTotals.map((item) => <div className="mb-5" key={item.name}><div className="flex justify-between text-xs mb-2"><span className="text-muted-foreground">{item.name}</span><span className="font-mono">{item.total.toLocaleString()}</span></div><div className="usage-track"><div className="usage-fill" style={{ width: `${item.total / maxZone * 100}%` }} /></div></div>)}{!zoneTotals.length && <p className="text-xs text-muted-foreground">No material movements recorded.</p>}</section></div>
    <div className="toolbar flex justify-between flex-wrap gap-3 items-center"><h2 className="section-heading">Batch & trip reports</h2><div className="flex flex-wrap gap-2"><label className="flex items-center gap-2 text-[10px] text-muted-foreground">From<input aria-label="Report start date" type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="field w-32 text-[10px]" /></label><label className="flex items-center gap-2 text-[10px] text-muted-foreground">To<input aria-label="Report end date" type="date" value={to} onChange={(event) => setTo(event.target.value)} className="field w-32 text-[10px]" /></label></div></div>
    <div className="flex flex-wrap gap-3 mt-4"><select aria-label="Material filter" className="field w-40 text-xs" value={material} onChange={(event) => setMaterial(event.target.value)}>{["All materials", ...new Set(materials.map((event) => event.material))].map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Material zone" className="field w-40 text-xs" value={zone} onChange={(event) => setZone(event.target.value)}>{["All zones", ...zoneNames].map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Report shift" className="field w-40 text-xs" value={shift} onChange={(event) => setShift(event.target.value)}>{["All shifts", "Day", "Night"].map((item) => <option key={item}>{item}</option>)}</select><span className="ml-auto text-xs text-muted-foreground self-center">{filtered.length} real events</span></div>
    <div className="table-wrap"><table className="data-table"><thead><tr>{["Batch / trip", "Material", "Count", "Vehicle", "Zone", "Activity", "Timestamp", ""].map((header, index) => <th key={index}>{header}</th>)}</tr></thead><tbody>{filtered.map((event) => <tr key={event.id}><td className="font-mono text-muted-foreground">{event.batch}</td><td className="font-medium">{event.material}</td><td className="font-mono text-primary">{event.quantity.toLocaleString()}<span className="text-[10px] text-muted-foreground ml-1">{event.unit}</span></td><td className="font-mono text-xs">{event.vehicle}</td><td>{event.zone}</td><td><Pill tone={event.activity === "Produced" ? "success" : "info"}>{event.activity}</Pill></td><td className="font-mono text-xs">{event.time}<p className="text-[9px] text-muted-foreground mt-1">{event.date} · {event.shift}</p></td><td><Button variant="ghost" size="icon" title={`Open camera for ${event.batch}`} aria-label={`Open camera for ${event.batch}`} disabled={!event.cameraId} onClick={() => setCamera(cameras.find((item) => item.id === event.cameraId) ?? null)}><ArrowUpRight /></Button></td></tr>)}</tbody></table>{!filtered.length && <EmptyState text="No material events for this date range and filters." />}</div>
    <Playback camera={camera} onClose={() => setCamera(null)} />
    <Dialog open={record} onOpenChange={setRecord}><DialogContent><DialogTitle>Record material movement</DialogTitle><DialogDescription>Create a real batch or trip record</DialogDescription><form className="space-y-4" onSubmit={recordMovement}><div className="grid grid-cols-2 gap-4"><label><span className="field-label">Batch ID</span><input className="field font-mono" name="batch" required placeholder="B-1001" /></label><label><span className="field-label">Material</span><input className="field" name="material" required placeholder="Bricks" /></label></div><div className="grid grid-cols-2 gap-4"><label><span className="field-label">Quantity</span><input className="field" name="quantity" type="number" min="0" step="any" required /></label><label><span className="field-label">Unit</span><select className="field" name="unit"><option>items</option><option>tons</option><option>kg</option><option>pallets</option></select></label></div><label className="block"><span className="field-label">Camera / zone</span><select className="field" name="cameraId"><option value="none">Manual entry</option>{cameras.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.zone}</option>)}</select></label><div className="grid grid-cols-2 gap-4"><label><span className="field-label">Activity</span><select className="field" name="activity"><option>Produced</option><option>Loaded</option><option>Unloaded</option><option>Moved</option></select></label><label><span className="field-label">Shift</span><select className="field" name="shift"><option>Day</option><option>Night</option></select></label></div><Button className="w-full" type="submit">Save movement</Button></form></DialogContent></Dialog>
  </>;
}
