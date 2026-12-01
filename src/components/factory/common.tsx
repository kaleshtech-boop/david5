import { type ReactNode } from "react";
import { Camera as CameraIcon, Download, ScanLine, Users, Truck, Boxes, Clock, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import type { Camera } from "@/lib/factory/data";
import { CameraStream } from "./camera-stream";
import { supabase } from "@/integrations/supabase/client";

export function PageTitle({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="page-title-row flex items-center justify-between gap-4">
      <div><h1 className="text-[25px] font-semibold leading-tight">{title}</h1><p className="mt-2 text-xs text-muted-foreground">{description}</p></div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
export function Pill({ children, tone = "success" }: { children: ReactNode; tone?: string }) {
  return <span className={`pill ${tone}`}><span className={`status-dot ${tone}`} />{children}</span>;
}
export function Metrics({ items }: { items: { label: string; value: string; note: string; icon: "camera" | "people" | "vehicle" | "material" | "clock"; tone?: string }[] }) {
  const icons = { camera: CameraIcon, people: Users, vehicle: Truck, material: Boxes, clock: Clock };
  return (
    <div className="metric-grid">{items.map((item) => {
      const Icon = icons[item.icon];
      return <div key={item.label} className="metric">
        <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{item.label}</span><div className={`metric-icon ${item.tone ?? ""}`}><Icon size={17} /></div></div>
        <div className="mt-1 flex items-baseline gap-2"><span className="metric-value">{item.value}</span></div>
        <div className="mt-3 text-[10px] text-muted-foreground flex gap-1.5 items-center"><span className={`status-dot ${item.tone ?? ""}`} />{item.note}</div>
      </div>;
    })}</div>
  );
}
export function SearchField({ value, onChange, placeholder = "Search..." }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <div className="search-field"><ScanLine /><input className="field" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></div>;
}
export function EmptyState({ text }: { text: string }) {
  return <div className="py-16 text-center text-muted-foreground"><ScanLine className="mx-auto mb-4" size={28} />{text}</div>;
}
export async function downloadSnapshot(camera: Camera) {
  if (!camera.snapshotUrl) { toast.error("No snapshot URL is configured for this camera"); return; }
  try {
    const headers = new Headers();
    if (camera.snapshotUrl.startsWith("/api/camera-bridge/")) {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) headers.set("Authorization", `Bearer ${data.session.access_token}`);
    }
    const response = await fetch(camera.snapshotUrl, { headers });
    if (!response.ok) throw new Error("Snapshot unavailable");
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `${camera.code}-snapshot.jpg`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Snapshot downloaded");
  } catch { toast.error("Snapshot could not be downloaded. Check camera access and CORS."); }
}
export function Playback({ camera, onClose, snapshot = false }: { camera: Camera | null; onClose: () => void; snapshot?: boolean }) {
  return (
    <Dialog open={Boolean(camera)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-auto">
        <DialogTitle>{camera?.name} · {snapshot ? "Current snapshot" : "Live camera"}</DialogTitle>
        <DialogDescription>{camera?.code} · Real camera source · No simulated playback</DialogDescription>
        {camera && <>
          <div className="relative overflow-hidden rounded aspect-video bg-surface"><CameraStream camera={camera} controls={!snapshot} /></div>
          <p className="text-xs text-muted-foreground">Recorded playback must be provided by your NVR. This window shows only the configured live stream or snapshot.</p>
          <Button variant="outline" onClick={() => downloadSnapshot(camera)}><Download />Download current snapshot</Button>
        </>}
      </DialogContent>
    </Dialog>
  );
}
export function ExportButton({ onClick }: { onClick: () => void }) {
  return <Button variant="outline" onClick={onClick}><Download />Export CSV</Button>;
}
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="flex items-center justify-between mb-4"><h2 className="section-heading">{children}</h2>{action}</div>;
}
export function ViewButton({ onClick }: { onClick: () => void }) {
  return <Button variant="ghost" size="sm" onClick={onClick}>View trail <ArrowUpRight size={13} /></Button>;
}
