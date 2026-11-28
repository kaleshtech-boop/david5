import { useState } from "react";
import { Plus, UserRound, Upload, ScanFace, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Metrics, SearchField, Pill, ExportButton, EmptyState, ViewButton } from "./common";
import { workedHours, filterRecords, downloadCsv, localDate, localTime, type Worker } from "@/lib/factory/data";
import { assignPersonEvent, saveWorker } from "@/lib/factory/factory.functions";

export function People() {
  const { workers, events, cameras, refresh } = useFactory();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [tab, setTab] = useState("Attendance");
  const [enroll, setEnroll] = useState(false);
  const [photo, setPhoto] = useState("");
  const [date, setDate] = useState(localDate(new Date().toISOString()));
  const [saving, setSaving] = useState(false);
  const attendance = workers.map((worker) => {
    const own = events.filter((event) => event.workerId === worker.id && localDate(event.occurredAt) === date).sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    const first = own[0];
    const last = own.at(-1);
    return { ...worker, checkIn: first ? localTime(first.occurredAt).slice(0, 5) : "", lastSeen: last ? localTime(last.occurredAt).slice(0, 5) : "", zone: last?.cameraId ? cameras.find((camera) => camera.id === last.cameraId)?.name ?? "—" : "—", status: own.length ? (worker.status === "Absent" ? "Present" : worker.status) : "Absent" };
  });
  const filtered = filterRecords(attendance, query, ["name", "code", "role"]).filter((worker) => status === "All statuses" || worker.status === status);
  const unknown = events.filter((event) => event.type === "person" && !event.workerId);
  async function enrollWorker(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const data = new FormData(event.currentTarget);
    try {
      await saveWorker({ data: { code: String(data.get("code")), name: String(data.get("name")), role: String(data.get("role")), shift: String(data.get("shift")), photo } });
      await refresh();
      setEnroll(false);
      setPhoto("");
      toast.success("Worker profile saved permanently");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "Worker could not be enrolled"); }
    finally { setSaving(false); }
  }
  return <>
    <PageTitle title="People & attendance" description="Real worker profiles and attendance derived from stored camera detections.">
      <ExportButton onClick={() => downloadCsv("factory-attendance", ["Worker ID", "Name", "Role", "Shift", "Check in", "Last seen", "Hours", "Status"], filtered.map((worker) => [worker.code, worker.name, worker.role, worker.shift, worker.checkIn, worker.lastSeen, workedHours(worker.checkIn, worker.lastSeen), worker.status]))} />
      <Button onClick={() => { setEnroll(true); setPhoto(""); }}><Plus />Enroll worker</Button>
    </PageTitle>
    <Metrics items={[
      { label: "Detected on selected date", value: String(attendance.filter((worker) => worker.checkIn).length), note: date, icon: "people" },
      { label: "Late arrivals", value: String(attendance.filter((worker) => worker.status === "Late" && worker.checkIn).length), note: "From saved worker status", icon: "clock", tone: "warning" },
      { label: "Worker profiles", value: String(workers.length), note: "Permanently stored", icon: "clock", tone: "info" },
      { label: "Unassigned person events", value: String(unknown.length), note: "Link to a worker for trails", icon: "people", tone: "warning" },
    ]} />
    <div className="flex border-b border-border gap-5 mb-5">{["Attendance", "Worker directory", "Unknown detections"].map((item) => <Button key={item} variant="ghost" onClick={() => setTab(item)} className={`rounded-none px-0 pb-4 h-auto text-xs ${tab === item ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}>{item}{item === "Unknown detections" && <span className="pill warning">{unknown.length}</span>}</Button>)}</div>
    <div className="toolbar flex items-center justify-between gap-4"><SearchField value={query} onChange={setQuery} placeholder="Search worker name or ID..." /><div className="flex gap-3"><input aria-label="Attendance date" type="date" value={date} className="field w-36 text-xs" onChange={(event) => setDate(event.target.value)} /><select className="field w-36 text-xs" aria-label="Attendance status" value={status} onChange={(event) => setStatus(event.target.value)}>{["All statuses", "Present", "Late", "Absent", "Overtime"].map((item) => <option key={item}>{item}</option>)}</select></div></div>
    {tab === "Unknown detections" ? <div className="mt-6 grid md:grid-cols-2 gap-4">{unknown.map((event) => <div className="border border-border rounded-md p-5 flex gap-4" key={event.id}>
      <div className="size-16 bg-muted flex items-center justify-center rounded overflow-hidden">{event.snapshotUrl ? <img src={event.snapshotUrl} alt="Unassigned person detection" className="size-full object-cover" /> : <ScanFace className="text-warning" size={30} />}</div>
      <div className="flex-1"><Pill tone="warning">Unassigned person event</Pill><p className="text-xs mt-2">{event.title}</p><p className="text-[10px] text-muted-foreground mt-1">{cameras.find((camera) => camera.id === event.cameraId)?.name ?? "Unknown camera"} · {localTime(event.occurredAt)}</p>
        {workers.length > 0 && <div className="flex gap-2 mt-3"><select aria-label={`Worker for event ${event.id}`} className="field text-xs" id={`worker-${event.id}`}><option value="">Select worker</option>{workers.map((worker) => <option value={worker.id} key={worker.id}>{worker.name}</option>)}</select><Button variant="outline" size="sm" onClick={async () => { const select = document.getElementById(`worker-${event.id}`) as HTMLSelectElement; if (!select.value) return; await assignPersonEvent({ data: { eventId: event.id, workerId: select.value } }); await refresh(); toast.success("Detection assigned to worker"); }}>Assign</Button></div>}
      </div>
    </div>)}{!unknown.length && <EmptyState text="No unassigned person detections." />}</div>
    : tab === "Worker directory" ? <div className="grid md:grid-cols-3 sm:grid-cols-2 gap-4 mt-6">{filtered.map((worker) => <div className="border border-border rounded-md bg-card p-5" key={worker.id}><div className="flex items-center gap-3"><div className="size-11 bg-secondary rounded-full grid place-items-center overflow-hidden">{worker.photo ? <img className="size-full object-cover" src={worker.photo} alt={worker.name} /> : <UserRound className="text-muted-foreground" size={22} />}</div><div><h3 className="text-sm font-medium">{worker.name}</h3><p className="text-xs text-muted-foreground mt-1">Worker #{worker.code}</p></div></div><div className="text-xs text-muted-foreground mt-4">{worker.role}<p className="mt-2">{worker.shift}</p></div><div className="flex justify-between items-center mt-4"><Pill tone={worker.status === "Absent" ? "offline" : worker.status === "Present" ? "success" : "warning"}>{worker.status}</Pill><ViewButton onClick={() => navigate({ to: "/playback", search: { q: worker.name } })} /></div></div>)}{!filtered.length && <EmptyState text="No worker profiles match your search." />}</div>
    : <div className="table-wrap"><table className="data-table"><thead><tr>{["Worker", "Role / Shift", "Check-in", "Last seen", "Active hours", "Current zone", "Status", ""].map((header, index) => <th key={index}>{header}</th>)}</tr></thead><tbody>{filtered.map((worker) => <tr key={worker.id}><td><div className="flex items-center gap-3"><div className="size-8 rounded-full bg-secondary grid place-items-center text-[10px]">{worker.name.split(" ").map((part) => part[0]).join("")}</div><div className="font-medium">{worker.name}<p className="text-[10px] text-muted-foreground font-mono mt-1">WRK-{worker.code}</p></div></div></td><td>{worker.role}<div className="text-[10px] text-muted-foreground mt-1">{worker.shift}</div></td><td className="font-mono">{worker.checkIn || "—"}</td><td className="font-mono">{worker.lastSeen || "—"}</td><td className="font-mono">{workedHours(worker.checkIn, worker.lastSeen)}</td><td className="text-muted-foreground">{worker.zone}</td><td><Pill tone={worker.status === "Absent" ? "offline" : worker.status === "Present" ? "success" : "warning"}>{worker.status}</Pill></td><td><ViewButton onClick={() => navigate({ to: "/playback", search: { q: worker.name } })} /></td></tr>)}</tbody></table>{!filtered.length && <EmptyState text="No workers match your search and date." />}</div>}
    <p className="text-[10px] text-muted-foreground mt-4">{filtered.length} worker profiles · Real detection history for {date}</p>
    <Dialog open={enroll} onOpenChange={setEnroll}><DialogContent className="max-h-[90vh] overflow-auto"><DialogTitle>Enroll worker</DialogTitle><DialogDescription>Permanent worker directory profile</DialogDescription><form className="space-y-4" onSubmit={enrollWorker}>
      <label className="flex items-center justify-center flex-col gap-2 border border-dashed border-border rounded-md h-28 cursor-pointer overflow-hidden">{photo ? <img src={photo} className="h-full object-contain" alt="Reference preview" /> : <><Upload size={22} className="text-primary" /><span className="text-xs text-muted-foreground">Upload reference photo · max 1 MB</span></>}<input aria-label="Worker reference photo" type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 1000000) { toast.error("Photo must be smaller than 1 MB"); return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") setPhoto(reader.result); }; reader.readAsDataURL(file); }} /></label>
      <div className="grid grid-cols-2 gap-4"><label><span className="field-label">Worker ID</span><input className="field" name="code" required /></label><label><span className="field-label">Full name</span><input className="field" name="name" required /></label></div>
      <label className="block"><span className="field-label">Role</span><input className="field" name="role" required /></label><label className="block"><span className="field-label">Shift</span><select className="field" name="shift"><option>Day · 08:00–17:00</option><option>Night · 20:00–08:00</option></select></label>
      <Button type="submit" className="w-full" disabled={saving}><Users />{saving ? "Saving…" : "Enroll worker"}</Button>
    </form></DialogContent></Dialog>
  </>;
}
