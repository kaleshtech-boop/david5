import { useCallback, useState } from "react";
import { Plus, Camera as CameraIcon, Users, Truck, Boxes, Maximize2, Grid2X2, Grid3X3, Square, Pencil, Play, ScanLine, CircleAlert, Activity, ArrowUpRight, Download, Trash2, Sparkles, Upload } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Metrics, Pill, Playback, SectionTitle, EmptyState } from "./common";
import { CameraStream } from "./camera-stream";
import { hasDeviceSource, isPlayableStreamUrl, localDate, localTime, type Camera, type CameraStatus } from "@/lib/factory/data";
import { analyzeCameraImage, deleteCamera, saveCamera, type AiAnalysis } from "@/lib/factory/factory.functions";

export function LiveWall() {
  const { cameras, nvrs, workers, events, materials, loading, error, refresh } = useFactory();
  const [layout, setLayout] = useState(2);
  const [zone, setZone] = useState("All zones");
  const [overlay, setOverlay] = useState(true);
  const [playback, setPlayback] = useState<Camera | null>(null);
  const [snapshot, setSnapshot] = useState(false);
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<Camera | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [streamStates, setStreamStates] = useState<Record<string, CameraStatus>>({});
  const [aiCamera, setAiCamera] = useState<Camera | null>(null);
  const [aiImage, setAiImage] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const updateStreamStatus = useCallback((id: string, status: CameraStatus) => {
    setStreamStates((current) => current[id] === status ? current : { ...current, [id]: status });
  }, []);
  const filtered = cameras.filter((camera) => (zone === "All zones" || camera.zone === zone) && (!focus || camera.id === focus));
  const today = localDate(new Date().toISOString());
  const todayEvents = events.filter((event) => localDate(event.occurredAt) === today);
  const todayMaterials = materials.filter((event) => event.date === today);
  const bricks = todayMaterials.filter((event) => event.material.toLowerCase() === "bricks").reduce((sum, event) => sum + event.quantity, 0);
  const online = cameras.filter((camera) => streamStates[camera.id] && streamStates[camera.id] !== "Offline").length;
  const openEditor = (camera: Camera | null) => { setEditing(camera); setEditor(true); };
  const openAnalysis = (camera: Camera) => { setAiCamera(camera); setAiImage(""); setAnalysis(null); };

  async function submitCamera(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const form = new FormData(event.currentTarget);
    const streamUrl = String(form.get("streamUrl")).trim();
    if (streamUrl && !isPlayableStreamUrl(streamUrl)) {
      setSaving(false);
      toast.error("The stream address must be a video link ending in .m3u8. Leave it empty to view the camera with its IP and login.");
      return;
    }
    try {
      await saveCamera({ data: {
        ...(editing ? { id: editing.id } : {}),
        code: String(form.get("code")).trim(),
        name: String(form.get("name")).trim(),
        zone: String(form.get("zone")).trim(),
        nvrId: String(form.get("nvrId")) === "none" ? null : String(form.get("nvrId")),
        streamUrl,
        snapshotUrl: String(form.get("snapshotUrl")).trim(),
        aiEnabled: form.get("aiEnabled") === "on",
        brand: String(form.get("brand")) as Camera["brand"],
        ipAddress: String(form.get("ipAddress") ?? "").trim(),
        username: String(form.get("username") ?? "").trim(),
        channel: Number(form.get("channel")) > 0 ? Number(form.get("channel")) : null,
        ...(String(form.get("password") ?? "") ? { password: String(form.get("password")) } : {}),
      } });
      await refresh();
      setEditor(false);
      toast.success(editing ? "Camera name and settings saved" : "Camera added to the live wall");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "Camera could not be saved"); }
    finally { setSaving(false); }
  }
  async function runAnalysis() {
    if (!aiCamera) return;
    setAnalyzing(true);
    try {
      const result = await analyzeCameraImage({ data: { cameraId: aiCamera.id, ...(aiImage ? { image: aiImage } : {}) } });
      setAnalysis(result);
      await refresh();
      toast.success("Real AI analysis saved to detection events");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "AI analysis failed"); }
    finally { setAnalyzing(false); }
  }
  if (loading) return <div className="py-32 text-center text-sm text-muted-foreground">Loading your secure factory workspace…</div>;
  if (error) return <EmptyState text={error} />;
  return <>
    <PageTitle title="Live camera wall" description="Real NVR streams, saved cameras, and on-demand Lovable AI detection.">
      <Pill tone="info">Live backend</Pill><Button onClick={() => openEditor(null)}><Plus />Add camera</Button>
    </PageTitle>
    <Metrics items={[
      { label: "Connected cameras", value: String(online), note: `${cameras.length} configured · ${nvrs.filter((nvr) => nvr.status === "Online").length} NVRs online`, icon: "camera" },
      { label: "Workers detected today", value: String(workers.filter((worker) => worker.checkIn).length), note: `${todayEvents.filter((event) => event.type === "person").length} person detection records`, icon: "people", tone: "info" },
      { label: "Vehicle events today", value: String(todayEvents.filter((event) => event.type === "vehicle").length), note: `${events.filter((event) => event.type === "vehicle").length} stored captures`, icon: "vehicle", tone: "info" },
      { label: "Bricks recorded today", value: bricks.toLocaleString(), note: `${todayMaterials.length} material movements`, icon: "material", tone: "warning" },
    ]} />
    <div className="workspace">
      <section>
        <div className="toolbar flex items-center justify-between mb-4 gap-3">
          <div className="flex items-center gap-3"><h2 className="section-heading">Camera feeds <span className="text-[10px] font-normal text-muted-foreground bg-muted rounded px-1.5 py-0.5">{filtered.length}</span></h2>
            <select className="field w-36 text-xs h-8" aria-label="Filter camera zone" value={zone} onChange={(event) => { setZone(event.target.value); setFocus(null); }}>{["All zones", ...new Set(cameras.map((camera) => camera.zone))].map((item) => <option key={item}>{item}</option>)}</select>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant={overlay ? "secondary" : "ghost"} onClick={() => setOverlay(!overlay)} className="text-[10px]"><ScanLine />Detection labels <span className={overlay ? "text-primary" : "text-muted-foreground"}>{overlay ? "On" : "Off"}</span></Button>
            <div className="flex border border-border rounded p-0.5">{[{ n: 1, icon: Square }, { n: 2, icon: Grid2X2 }, { n: 3, icon: Grid3X3 }].map((item) => <Button key={item.n} variant={layout === item.n ? "secondary" : "ghost"} size="icon" className="size-7" title={`${item.n} × ${item.n} grid`} aria-label={`${item.n} × ${item.n} grid`} onClick={() => { setLayout(item.n); setFocus(null); }}><item.icon size={13} /></Button>)}</div>
          </div>
        </div>
        {focus && <Button variant="link" className="mb-3 p-0 h-auto" onClick={() => setFocus(null)}>← Back to all cameras</Button>}
        <div className={`camera-grid layout-${focus ? 1 : layout}`}>
          {filtered.map((camera) => {
            const cameraEvents = events.filter((event) => event.cameraId === camera.id);
            const latestPerson = cameraEvents.find((event) => event.type === "person");
            const latestVehicle = cameraEvents.find((event) => event.type === "vehicle");
            const status = streamStates[camera.id];
            return <article className="camera-tile" key={camera.id}>
              <div className="camera-picture">
                <CameraStream camera={camera} onStatus={(value) => updateStreamStatus(camera.id, value)} />
                <div className="camera-overlay-top"><span className="camera-tag font-mono"><span className={`status-dot ${status === "Offline" ? "offline" : ""}`} />{camera.code} · {status ? status.toUpperCase() : "CONNECTING"}</span><span className="camera-tag font-mono text-[8px]">LIVE SOURCE</span></div>
                {overlay && <div className="camera-overlay-bottom">
                  {latestPerson && <span className="camera-tag green"><Users size={10} />{String(latestPerson.payload["people_count"] ?? latestPerson.title)}</span>}
                  {latestVehicle && <span className="camera-tag amber"><Truck size={10} />{String(latestVehicle.payload["plate"] ?? latestVehicle.title)}</span>}
                </div>}
                <Button variant="ghost" size="icon" className="absolute right-2 bottom-2 size-6 bg-overlay text-foreground" title={`Focus ${camera.name}`} aria-label={`Focus ${camera.name}`} onClick={() => setFocus(camera.id)}><Maximize2 size={12} /></Button>
              </div>
              <div className="camera-footer"><div><h3>{camera.name}</h3><p>{camera.zone}<span className="mx-1">·</span><span className="font-mono">{nvrs.find((nvr) => nvr.id === camera.nvrId)?.name ?? "No NVR assigned"}</span></p></div>
                <div className="flex gap-0.5 items-center">
                  {camera.aiEnabled && <Button size="icon" variant="ghost" className="size-6 text-primary" title={`Run real AI on ${camera.name}`} aria-label={`Run real AI on ${camera.name}`} onClick={() => openAnalysis(camera)}><Sparkles size={12} /></Button>}
                  <Button size="icon" variant="ghost" className="size-6 text-muted-foreground" title={`Snapshot ${camera.name}`} aria-label={`Snapshot ${camera.name}`} onClick={() => { setSnapshot(true); setPlayback(camera); }}><CameraIcon size={12} /></Button>
                  <Button size="icon" variant="ghost" className="size-6 text-muted-foreground" title={`Live view ${camera.name}`} aria-label={`Live view ${camera.name}`} onClick={() => { setSnapshot(false); setPlayback(camera); }}><Play size={12} /></Button>
                  <Button size="icon" variant="ghost" className="size-6 text-muted-foreground" title={`Rename ${camera.name}`} aria-label={`Rename ${camera.name}`} onClick={() => openEditor(camera)}><Pencil size={12} /></Button>
                </div>
              </div>
            </article>;
          })}
        </div>
        {!filtered.length && <EmptyState text="No cameras configured. Add your first real NVR camera to begin." />}
        <div className="summary-strip">
          <div><div className="subtle-label">Today's detections</div><div className="mt-1 text-sm font-medium">{todayEvents.length} <span className="text-[10px] text-muted-foreground font-normal">stored events</span></div></div>
          <div><div className="subtle-label">Material activity</div><div className="mt-1 text-sm font-medium">{todayMaterials.length} <span className="text-[10px] text-muted-foreground font-normal">recorded movements</span></div></div>
          <div><div className="subtle-label">AI alerts</div><div className="mt-1 text-sm font-medium text-warning">{todayEvents.filter((event) => Array.isArray(event.payload["alerts"]) && event.payload["alerts"].length > 0).length} <span className="text-[10px] text-muted-foreground font-normal">require review</span></div></div>
        </div>
      </section>
      <aside className="events-column">
        <section><SectionTitle action={<span className="pill"><span className="status-dot" />STORED</span>}>Recent activity</SectionTitle>
          <div className="flex gap-4 text-[10px] text-muted-foreground border-b border-border pb-3"><span className="text-primary">Real detection events</span><span>{today}</span></div>
          {events.slice(0, 12).map((event) => {
            const Icon = event.type === "vehicle" ? Truck : event.type === "material" ? Boxes : event.type === "person" ? Users : CircleAlert;
            return <div className="event-item" key={event.id}><div className={`event-icon ${event.type === "system" ? "warning" : "info"}`}><Icon size={14} /></div><div className="flex-1"><div className="event-title">{event.title}</div><div className="text-[10px] text-muted-foreground leading-relaxed">{event.details}</div><div className="text-[9px] font-mono text-muted-foreground mt-1.5">{localTime(event.occurredAt)} · {cameras.find((camera) => camera.id === event.cameraId)?.name ?? "System"}</div></div></div>;
          })}
          {!events.length && <p className="text-xs text-muted-foreground py-6">No AI or NVR events recorded yet.</p>}
          <Button asChild variant="ghost" className="w-full text-[11px] text-muted-foreground mt-2"><Link to="/playback" search={{ q: "" }}>Search all activity<ArrowUpRight size={12} /></Link></Button>
        </section>
        <section className="health-panel"><SectionTitle><Activity size={14} className="text-primary" />System health</SectionTitle>
          <div className="space-y-4 text-[11px]">
            <div className="flex justify-between"><span className="text-muted-foreground">Backend</span><span className="text-primary flex gap-1.5 items-center"><span className="status-dot" />Connected</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">AI processing</span><span className="text-primary">Lovable AI ready</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">NVR connections</span><span>{nvrs.filter((nvr) => nvr.status === "Online").length} / {nvrs.length} online</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Retention policy</span><span>Server configured</span></div>
          </div><Button variant="outline" size="sm" className="w-full mt-5 text-[10px]" asChild><Link to="/settings"><Activity size={12} />Manage NVR & AI</Link></Button>
        </section>
      </aside>
    </div>
    <Playback camera={playback} onClose={() => setPlayback(null)} snapshot={snapshot} />
    <Dialog open={editor} onOpenChange={setEditor}><DialogContent className="max-h-[92vh] overflow-auto"><DialogTitle>{editing ? `Rename / configure ${editing.name}` : "Add real camera"}</DialogTitle><DialogDescription>Saved permanently in your authenticated backend</DialogDescription>
      <form key={editing?.id ?? "new"} className="space-y-4" onSubmit={submitCamera}>
        <div className="grid grid-cols-2 gap-4"><label><span className="field-label">Camera ID</span><input className="field font-mono" name="code" required defaultValue={editing?.code ?? `CAM-${String(cameras.length + 1).padStart(2, "0")}`} readOnly={Boolean(editing)} /></label><label><span className="field-label">Camera name</span><input className="field" name="name" required defaultValue={editing?.name ?? ""} placeholder="e.g. Packing Area" /></label></div>
        <label className="block"><span className="field-label">Zone</span><input className="field" name="zone" required defaultValue={editing?.zone ?? ""} placeholder="e.g. Production Zone" /></label>
        <label className="block"><span className="field-label">NVR / recorder</span><select className="field" name="nvrId" defaultValue={editing?.nvrId ?? "none"}><option value="none">No NVR assigned</option>{nvrs.map((nvr) => <option value={nvr.id} key={nvr.id}>{nvr.name} · {nvr.kind}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-4"><label><span className="field-label">Camera brand</span><select className="field" name="brand" defaultValue={editing?.brand ?? "hikvision"}><option value="hikvision">Hikvision</option><option value="hifocus">HiFocus</option><option value="cpplus">CP Plus</option><option value="generic">Other</option></select></label><label><span className="field-label">NVR channel no.</span><input className="field" type="number" min={1} max={256} name="channel" defaultValue={editing?.channel ?? ""} placeholder="e.g. 1" /></label></div>
        <label className="block"><span className="field-label">IP camera address (IP or IP:port)</span><input className="field font-mono text-xs" name="ipAddress" defaultValue={editing?.ipAddress ?? ""} placeholder="203.0.113.25:8081" /></label>
        <div className="grid grid-cols-2 gap-4"><label><span className="field-label">Camera username</span><input className="field" name="username" autoComplete="off" defaultValue={editing?.username ?? ""} placeholder="admin" /></label><label><span className="field-label">Camera password {editing && "(unchanged if blank)"}</span><input className="field" type="password" name="password" autoComplete="new-password" /></label></div>
        <p className="text-[10px] text-muted-foreground">Use an NVR + channel, or a direct IP camera with its login. Stream/snapshot URLs below are optional.</p>
        <label className="block"><span className="field-label">HTTPS HLS stream URL (.m3u8)</span><input className="field font-mono text-xs" type="url" name="streamUrl" defaultValue={editing?.streamUrl ?? ""} placeholder="Leave empty for IP cameras and NVRs" /></label>
        <label className="block"><span className="field-label">Snapshot image URL</span><input className="field font-mono text-xs" type="url" name="snapshotUrl" defaultValue={editing?.snapshotUrl ?? ""} placeholder="https://nvr.example.com/camera1.jpg" /></label>
        <label className="flex items-center gap-3 text-xs"><input type="checkbox" name="aiEnabled" className="accent-primary" defaultChecked={editing?.aiEnabled ?? true} />Enable real Lovable AI analysis</label>
        <p className="text-[10px] text-muted-foreground leading-5">RTSP cannot play directly in a browser. Use Frigate, go2rtc, MediaMTX, or your NVR bridge to provide HTTPS HLS and snapshot URLs. Local addresses also need secure remote access.</p>
        <div className="flex justify-between gap-2"><Button type="button" variant="outline" onClick={() => { setEditor(false); if (editing) openAnalysis(editing); }}><Sparkles />Test AI</Button><Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save name & settings" : "Add camera"}</Button></div>
      </form>
      {editing && <Button variant="ghost" className="text-destructive w-full" onClick={async () => { if (!window.confirm(`Delete ${editing.name}?`)) return; await deleteCamera({ data: { id: editing.id } }); await refresh(); setEditor(false); toast.success("Camera deleted"); }}><Trash2 />Delete camera</Button>}
    </DialogContent></Dialog>
    <Dialog open={Boolean(aiCamera)} onOpenChange={(open) => { if (!open) setAiCamera(null); }}><DialogContent><DialogTitle>Real AI analysis · {aiCamera?.name}</DialogTitle><DialogDescription>Lovable AI analyzes only the image you provide or the configured camera snapshot.</DialogDescription>
      <label className="flex items-center justify-center flex-col gap-2 border border-dashed border-border rounded-md h-28 cursor-pointer overflow-hidden">{aiImage ? <img src={aiImage} className="h-full object-contain" alt="AI analysis upload" /> : <><Upload size={22} className="text-primary" /><span className="text-xs text-muted-foreground">Optional: upload a current camera image</span></>}<input aria-label="AI camera image" type="file" accept="image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 8000000) { toast.error("Image must be smaller than 8 MB"); return; } const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === "string") setAiImage(reader.result); }; reader.readAsDataURL(file); }} /></label>
      {analysis && <div className="bg-surface border border-border rounded p-4 text-xs space-y-2"><p>{analysis.summary}</p><p className="text-primary">{analysis.people_count} people · {analysis.vehicles.length} vehicles · {analysis.materials.length} material groups</p>{analysis.alerts.map((alert) => <p className="text-warning" key={alert}>{alert}</p>)}</div>}
      <Button onClick={runAnalysis} disabled={analyzing || (!aiImage && !aiCamera?.snapshotUrl && !(aiCamera && hasDeviceSource(aiCamera)))}><Sparkles />{analyzing ? "Analyzing real image…" : "Analyze with Lovable AI"}</Button>
      {!aiImage && !aiCamera?.snapshotUrl && !(aiCamera && hasDeviceSource(aiCamera)) && <p className="text-[10px] text-warning">Upload an image or configure a snapshot URL first.</p>}
    </DialogContent></Dialog>
  </>;
}
