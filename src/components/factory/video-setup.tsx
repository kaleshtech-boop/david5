import { useState } from "react";
import { Camera, CheckCircle2, ExternalLink, MonitorCog, Network, Play, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { connectCameraBridge } from "@/lib/factory/factory.functions";
import type { Camera as CameraRecord, Nvr } from "@/lib/factory/data";

export function VideoSetup({ cameras, nvrs, onAdd, onChanged }: {
  cameras: CameraRecord[];
  nvrs: Nvr[];
  onAdd: (kind: Nvr["kind"]) => void;
  onChanged: () => Promise<void>;
}) {
  const bridges = nvrs.filter((nvr) => nvr.kind === "go2rtc");
  const eligible = cameras.filter((camera) => camera.ipAddress || (camera.nvrId && camera.channel));
  const [cameraId, setCameraId] = useState("");
  const [bridgeId, setBridgeId] = useState("");
  const [connecting, setConnecting] = useState(false);
  const selectedCamera = cameraId || eligible[0]?.id || "";
  const selectedBridge = bridgeId || bridges[0]?.id || "";

  async function connect() {
    if (!selectedCamera || !selectedBridge) return;
    setConnecting(true);
    try {
      const result = await connectCameraBridge({ data: { cameraId: selectedCamera, bridgeId: selectedBridge } });
      await onChanged();
      if (result.online) toast.success(result.message);
      else toast.warning(result.message);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Camera video could not be connected");
    } finally {
      setConnecting(false);
    }
  }

  return <section className="settings-section">
    <div className="mb-5"><h2 className="section-heading"><Play className="text-primary" size={16} />Live video setup</h2><p className="text-xs text-muted-foreground mt-2">Three real connection paths. No camera is marked online until its source answers.</p></div>
    <div className="grid lg:grid-cols-3 gap-4">
      <div className="border border-border rounded-md p-4 flex flex-col gap-3">
        <Camera className="text-primary" size={20} />
        <div><h3 className="text-sm font-medium">1. Direct camera video</h3><p className="text-[11px] text-muted-foreground mt-2 leading-5">Discovers the camera's RTSP video through ONVIF, then registers it with go2rtc. Port 554 stays between the camera and bridge.</p></div>
        <label><span className="field-label">Camera</span><select className="field text-xs" aria-label="Camera for bridge video" value={selectedCamera} onChange={(event) => setCameraId(event.target.value)}>{eligible.map((camera) => <option value={camera.id} key={camera.id}>{camera.name} · {camera.code}</option>)}</select></label>
        <label><span className="field-label">go2rtc bridge</span><select className="field text-xs" aria-label="go2rtc bridge" value={selectedBridge} onChange={(event) => setBridgeId(event.target.value)} disabled={!bridges.length}>{bridges.map((bridge) => <option value={bridge.id} key={bridge.id}>{bridge.name}</option>)}{!bridges.length && <option>Add a bridge first</option>}</select></label>
        <Button className="mt-auto" disabled={!selectedCamera || !selectedBridge || connecting} onClick={connect}><Play />{connecting ? "Connecting real video…" : "Connect camera video"}</Button>
      </div>
      <div className="border border-border rounded-md p-4 flex flex-col gap-3">
        <MonitorCog className="text-primary" size={20} />
        <div><h3 className="text-sm font-medium">2. Small PC bridge</h3><p className="text-[11px] text-muted-foreground mt-2 leading-5">Install go2rtc on an always-on PC on the camera's network. Open its web page on port 1984, then add that reachable address here. Use HTTPS and a strong bridge login for internet access.</p></div>
        <ol className="text-[11px] text-muted-foreground space-y-2 list-decimal pl-4"><li>Download and start go2rtc on the PC.</li><li>Confirm the PC can reach camera port 554.</li><li>Add the bridge below, then use option 1.</li></ol>
        <div className="flex flex-wrap gap-2 mt-auto"><Button variant="outline" onClick={() => onAdd("go2rtc")}><Server />Add go2rtc bridge</Button><Button variant="ghost" asChild><a href="https://go2rtc.org/" target="_blank" rel="noreferrer">Official setup<ExternalLink /></a></Button></div>
      </div>
      <div className="border border-border rounded-md p-4 flex flex-col gap-3">
        <Network className="text-primary" size={20} />
        <div><h3 className="text-sm font-medium">3. Add an NVR instead</h3><p className="text-[11px] text-muted-foreground mt-2 leading-5">Connect the camera to a Hikvision, HiFocus, or CP Plus recorder. Saving the recorder adds every detected channel to the Live Wall automatically.</p></div>
        <div className="text-[11px] text-muted-foreground flex gap-2"><CheckCircle2 size={15} className="text-primary shrink-0" />Recorder IP, port, username, password and channel discovery are already supported.</div>
        <Button variant="outline" className="mt-auto" onClick={() => onAdd("hikvision")}><Network />Add NVR</Button>
      </div>
    </div>
  </section>;
}
