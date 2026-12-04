import { useEffect, useState } from "react";
import { HardDrive, Network, Save, Radio, Plus, Pencil, Sparkles, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Pill } from "./common";
import { deleteNvr, saveNvr, saveSystemSettings, testNvrConnection } from "@/lib/factory/factory.functions";
import type { Nvr } from "@/lib/factory/data";
import { VideoSetup } from "./video-setup";

const brandNames = { hikvision: "Hikvision", hifocus: "HiFocus", cpplus: "CP Plus", frigate: "Frigate", go2rtc: "go2rtc", generic: "Other HTTP NVR" };
export function Settings() {
  const { nvrs, cameras, settings, refresh } = useFactory();
  const [destination, setDestination] = useState(settings.recordingDestination);
  const [retention, setRetention] = useState(String(settings.retentionDays));
  const [snapshots, setSnapshots] = useState(settings.saveSnapshots);
  const [logs, setLogs] = useState(settings.keepLogs);
  const [path, setPath] = useState(settings.recordingPath);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<Nvr | null>(null);
  const [kind, setKind] = useState<Nvr["kind"]>("hikvision");
  const [testing, setTesting] = useState("");
  useEffect(() => {
    setDestination(settings.recordingDestination);
    setRetention(String(settings.retentionDays));
    setSnapshots(settings.saveSnapshots);
    setLogs(settings.keepLogs);
    setPath(settings.recordingPath);
  }, [settings]);
  const openEditor = (nvr: Nvr | null, preset: Nvr["kind"] = "hikvision") => { setEditing(nvr); setKind(nvr?.kind ?? preset); setEditor(true); };
  async function submitNvr(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const port = String(form.get("port") ?? "").trim();
      const protocol = String(form.get("protocol")) === "https" ? "https" : "http";
      const host = String(form.get("host")).trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
      const result = await saveNvr({ data: {
        ...(editing ? { id: editing.id } : {}),
        name: String(form.get("name")),
        kind: String(form.get("kind")) as Nvr["kind"],
        baseUrl: `${protocol}://${host}${port && port !== (protocol === "https" ? "443" : "80") ? `:${port}` : ""}`,
        channels: Math.max(1, Number(form.get("channels")) || 8),
        username: String(form.get("username")),
        ...(String(form.get("password")) ? { password: String(form.get("password")) } : {}),
      } });
      await refresh();
      setEditor(false);
      if (result.online === false) toast.warning(`NVR saved, but it did not answer: ${result.message}`);
      else toast.success(result.added ? `NVR connected · ${result.added} cameras added to the Live Wall` : result.channels === 0 ? "Bridge saved · connect a camera in Live video setup" : "NVR connected · all cameras already on the Live Wall");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "NVR could not be saved"); }
  }
  async function testConnection(id: string) {
    setTesting(id);
    try {
      const result = await testNvrConnection({ data: { id } });
      if (result.online) toast.success(result.message); else toast.warning(result.message);
      await refresh();
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "Connection test failed"); }
    finally { setTesting(""); }
  }
  async function saveSettings() {
    setSaving(true);
    try {
      await saveSystemSettings({ data: {
        recordingDestination: destination,
        recordingPath: path,
        retentionDays: Number(retention) as 7 | 14 | 30 | 60 | 90,
        saveSnapshots: snapshots,
        keepLogs: logs,
        aiModel: "openai/gpt-6-astra",
      } });
      await refresh();
      toast.success("System settings saved to the backend");
    } catch (caught) { toast.error(caught instanceof Error ? caught.message : "Settings could not be saved"); }
    finally { setSaving(false); }
  }
  return <>
    <PageTitle title="NVR & system settings" description="Connect real recorders, configure storage policy, and run built-in Lovable AI."><Button onClick={saveSettings} disabled={saving}><Save />{saving ? "Saving…" : "Save system settings"}</Button></PageTitle>
    <div className="mt-7"><VideoSetup cameras={cameras} nvrs={nvrs} onAdd={(preset) => openEditor(null, preset)} onChanged={refresh} /></div>
    <section className="settings-section">
      <div className="flex justify-between mb-5"><h2 className="section-heading"><Network className="text-primary" size={16} />NVR & bridge connections</h2><Button size="sm" onClick={() => openEditor(null)}><Plus />Add NVR</Button></div>
      <p className="text-xs text-muted-foreground mb-5">Hikvision, HiFocus, CP Plus, Frigate, go2rtc, and compatible HTTP recorders. Credentials are never returned to the browser after saving.</p>
      <div className="space-y-3">{nvrs.map((nvr) => <div className="border border-border rounded-md p-4 flex flex-wrap items-center gap-4" key={nvr.id}>
        <div className="size-10 rounded bg-secondary grid place-items-center"><HardDrive size={19} className="text-primary" /></div>
        <div className="flex-1 min-w-48"><h3 className="text-sm font-medium">{nvr.name}</h3><p className="text-[10px] text-muted-foreground mt-1 font-mono">{brandNames[nvr.kind]} · {nvr.baseUrl}</p><p className="text-[10px] text-muted-foreground mt-1">{cameras.filter((camera) => camera.nvrId === nvr.id).length} cameras assigned</p></div>
        <Pill tone={nvr.status === "Online" ? "success" : nvr.status === "Offline" ? "warning" : "info"}>{nvr.status}</Pill>
        <Button variant="outline" size="sm" disabled={testing === nvr.id} onClick={() => testConnection(nvr.id)}><Radio />{testing === nvr.id ? "Testing…" : "Test connection"}</Button>
        <Button variant="ghost" size="icon" title={`Edit ${nvr.name}`} aria-label={`Edit ${nvr.name}`} onClick={() => openEditor(nvr)}><Pencil /></Button>
        <Button variant="ghost" size="icon" title={`Delete ${nvr.name}`} aria-label={`Delete ${nvr.name}`} onClick={async () => { if (!window.confirm(`Delete ${nvr.name} and its cameras from the Live Wall?`)) return; await deleteNvr({ data: { id: nvr.id } }); await refresh(); toast.success("NVR deleted"); }}><Trash2 /></Button>
        {nvr.lastError && <p className="w-full text-[10px] text-warning">{nvr.lastError}</p>}
      </div>)}{!nvrs.length && <div className="border border-dashed border-border rounded-md p-8 text-center text-xs text-muted-foreground">No NVR connected. Add your recorder to run a real connection test.</div>}</div>
    </section>
    <section className="settings-section"><h2 className="section-heading mb-6"><Sparkles className="text-primary" size={16} />Real AI detection</h2>
      <div className="grid md:grid-cols-3 gap-5">
        <div className="border border-border rounded-md p-4"><span className="field-label">AI provider</span><div className="text-sm mt-2 flex items-center gap-2"><ShieldCheck className="text-primary" size={17} />Lovable AI · Built in</div><p className="text-[10px] text-muted-foreground mt-2">No Gemini, Grok, or other API key to manage.</p></div>
        <div className="border border-border rounded-md p-4"><span className="field-label">Vision model</span><div className="text-sm mt-2 font-mono">openai/gpt-6-astra</div><p className="text-[10px] text-muted-foreground mt-2">People, vehicles, plates, materials, and alerts.</p></div>
        <div className="border border-border rounded-md p-4"><span className="field-label">How it runs</span><div className="text-sm mt-2">On-demand snapshot analysis</div><p className="text-[10px] text-muted-foreground mt-2">Use the sparkle button on any AI-enabled camera. Results are saved permanently.</p></div>
      </div>
    </section>
    <section className="settings-section"><h2 className="section-heading mb-6">Recording & retention policies</h2>
      <div className="grid md:grid-cols-3 gap-8">
        <label><span className="field-label">Recording destination</span><select className="field" value={destination} onChange={(event) => setDestination(event.target.value)}><option>Local / Internal</option><option>NVR managed</option></select><p className="text-[10px] text-muted-foreground mt-2">Actual recording remains on your NVR or connected storage.</p></label>
        <label><span className="field-label">Recording retention</span><select className="field" aria-label="Recording retention" value={retention} onChange={(event) => setRetention(event.target.value)}>{[7, 14, 30, 60, 90].map((days) => <option key={days} value={days}>{days} days</option>)}</select></label>
        <label><span className="field-label">Recording directory / NVR path</span><input className="field font-mono text-xs" value={path} onChange={(event) => setPath(event.target.value)} /></label>
        <div><div className="flex items-center justify-between"><span className="text-xs">Save event snapshots</span><Switch aria-label="Save event snapshots" checked={snapshots} onCheckedChange={setSnapshots} /></div><p className="text-[10px] text-muted-foreground mt-3">Stored when supported by the connected recorder</p></div>
        <div><div className="flex items-center justify-between"><span className="text-xs">Keep activity logs</span><Switch aria-label="Keep activity logs" checked={logs} onCheckedChange={setLogs} /></div><p className="text-[10px] text-muted-foreground mt-3">Attendance, AI, and operational events</p></div>
      </div>
    </section>
    <section className="settings-section"><h2 className="section-heading mb-4">System information</h2><div className="grid grid-cols-2 md:grid-cols-4 gap-5 text-xs">{[
      { label: "Application", value: "FactoryGuard AI v2.0.0 · Live mode" },
      { label: "Facility", value: "David Associates · Architecture, Consultation and Construction" },
      { label: "Timezone", value: "Asia/Kolkata (IST)" },
      { label: "Data source", value: "Authenticated Lovable Cloud backend" },
    ].map((item) => <div key={item.label}><div className="text-muted-foreground mb-2">{item.label}</div>{item.value}</div>)}</div></section>
    <Dialog open={editor} onOpenChange={setEditor}><DialogContent><DialogTitle>{editing ? `Edit ${editing.name}` : "Add NVR"}</DialogTitle><DialogDescription>Real recorder connection · Administrator only</DialogDescription>
      <form className="space-y-4" onSubmit={submitNvr}>
        <label className="block"><span className="field-label">Connection name</span><input className="field" name="name" required defaultValue={editing?.name ?? ""} placeholder="Main factory NVR" /></label>
        <label className="block"><span className="field-label">Brand / software</span><select className="field" name="kind" value={kind} onChange={(event) => setKind(event.target.value as Nvr["kind"])}>{Object.entries(brandNames).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <div className="grid grid-cols-[84px_minmax(0,1fr)_90px_90px] gap-3"><label><span className="field-label">Protocol</span><select className="field" name="protocol" defaultValue={editing?.baseUrl.startsWith("https:") ? "https" : "http"}><option value="http">HTTP</option><option value="https">HTTPS</option></select></label><label><span className="field-label">IP / DDNS</span><input className="field font-mono text-xs" name="host" required defaultValue={editing ? editing.baseUrl.replace(/^https?:\/\//, "").replace(/:\d+$/, "") : ""} placeholder="203.0.113.25" /></label><label><span className="field-label">Port</span><input className="field font-mono text-xs" name="port" inputMode="numeric" defaultValue={editing ? (/:(\d+)$/.exec(editing.baseUrl)?.[1] ?? (editing.baseUrl.startsWith("https:") ? "443" : "80")) : kind === "go2rtc" ? "1984" : "80"} /></label><label><span className="field-label">Channels</span><input className="field" type="number" min={1} max={256} name="channels" defaultValue={editing?.channels ?? 8} disabled={kind === "go2rtc"} /></label></div>
        <div className="grid grid-cols-2 gap-4"><label><span className="field-label">Username</span><input className="field" name="username" autoComplete="off" defaultValue={editing?.username ?? "admin"} /></label><label><span className="field-label">Password {editing && "(unchanged if blank)"}</span><input className="field" name="password" type="password" autoComplete="new-password" /></label></div>
        <p className="text-[10px] text-muted-foreground leading-5">After saving, every channel is added to the Live Wall automatically (channel count is read from the NVR when possible). The address must be reachable from the internet: use your public IP or DDNS and forward the NVR HTTP port on your router. The server tests the brand's actual device endpoint. Hikvision/HiFocus use ISAPI; CP Plus uses its CGI system endpoint. Some devices require Digest authentication or a local bridge. The server must be able to reach this address.</p>
        <Button type="submit" className="w-full"><Save />Save NVR connection</Button>
      </form>
    </DialogContent></Dialog>
  </>;
}
