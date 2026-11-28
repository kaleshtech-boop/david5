import { useEffect, useState, type ReactNode } from "react";
import {
  Camera as CameraIcon,
  Download,
  Play,
  Pause,
  ScanLine,
  Users,
  Truck,
  Boxes,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import type { Camera } from "@/lib/factory/data";
export function PageTitle({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-title-row flex items-center justify-between gap-4">
      <div>
        <h1 className="text-[25px] font-semibold leading-tight">{title}</h1>
        <p className="mt-2 text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
export function Pill({ children, tone = "success" }: { children: ReactNode; tone?: string }) {
  return (
    <span className={`pill ${tone}`}>
      <span className={`status-dot ${tone}`} />
      {children}
    </span>
  );
}
export function Metrics({
  items,
}: {
  items: {
    label: string;
    value: string;
    note: string;
    icon: "camera" | "people" | "vehicle" | "material" | "clock";
    tone?: string;
  }[];
}) {
  const icons = {
    camera: CameraIcon,
    people: Users,
    vehicle: Truck,
    material: Boxes,
    clock: Clock,
  };
  return (
    <div className="metric-grid">
      {items.map((item) => {
        const Icon = icons[item.icon];
        return (
          <div key={item.label} className="metric">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{item.label}</span>
              <div className={`metric-icon ${item.tone ?? ""}`}>
                <Icon size={17} />
              </div>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="metric-value">{item.value}</span>
            </div>
            <div className="mt-3 text-[10px] text-muted-foreground flex gap-1.5 items-center">
              <span className={`status-dot ${item.tone ?? ""}`} />
              {item.note}
            </div>
          </div>
        );
      })}
    </div>
  );
}
export function SearchField({
  value,
  onChange,
  placeholder = "Search...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="search-field">
      <ScanLine />
      <input
        className="field"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function EmptyState({ text }: { text: string }) {
  return (
    <div className="py-16 text-center text-muted-foreground">
      <ScanLine className="mx-auto mb-4" size={28} />
      {text}
    </div>
  );
}
export async function downloadSnapshot(camera: Camera) {
  try {
    const response = await fetch(camera.image);
    if (!response.ok) throw new Error("Snapshot unavailable");
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = `${camera.id}-snapshot.jpg`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Snapshot downloaded");
  } catch {
    toast.error("Snapshot could not be downloaded");
  }
}
export function Playback({
  camera,
  onClose,
  snapshot = false,
}: {
  camera: Camera | null;
  onClose: () => void;
  snapshot?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [speed, setSpeed] = useState("1");
  useEffect(() => {
    setPosition(0);
    setPlaying(false);
  }, [camera]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () =>
        setPosition((p) => {
          if (p >= 100) {
            setPlaying(false);
            return 100;
          }
          return Math.min(100, p + Number(speed));
        }),
      500,
    );
    return () => clearInterval(timer);
  }, [playing, speed]);
  return (
    <Dialog
      open={Boolean(camera)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-auto">
        <DialogTitle>
          {camera?.name} · {snapshot ? "Snapshot" : "Event playback"}
        </DialogTitle>
        <DialogDescription>
          {camera?.id} · 28 Nov 2026 · Sample {snapshot ? "capture" : "event sequence"}
        </DialogDescription>
        {camera && (
          <>
            <div className="relative overflow-hidden rounded">
              <img
                className="playback-image"
                src={camera.image}
                alt={`${camera.name} recorded event`}
              />
              <span className="camera-tag absolute left-3 top-3 font-mono">
                {snapshot ? "SNAPSHOT" : playing ? "PLAYING" : "PAUSED"} · 14:32:
                {String(Math.floor(position * 0.6)).padStart(2, "0")}
              </span>
              <span className="camera-tag absolute right-3 bottom-3">Sample footage</span>
            </div>
            {!snapshot && (
              <>
                <input
                  aria-label="Playback timeline"
                  type="range"
                  min="0"
                  max="100"
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <div className="flex items-center gap-3">
                  <Button
                    variant="secondary"
                    size="icon"
                    title={playing ? "Pause playback" : "Play playback"}
                    aria-label={playing ? "Pause playback" : "Play playback"}
                    onClick={() => setPlaying(!playing)}
                  >
                    {playing ? <Pause /> : <Play />}
                  </Button>
                  <span className="font-mono text-xs text-muted-foreground">
                    00:{String(Math.floor(position * 0.6)).padStart(2, "0")} / 01:00
                  </span>
                  <select
                    aria-label="Playback speed"
                    className="field ml-auto w-20"
                    value={speed}
                    onChange={(e) => setSpeed(e.target.value)}
                  >
                    {["0.5", "1", "2", "4"].map((s) => (
                      <option key={s} value={s}>
                        {s}×
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <Button variant="outline" onClick={() => downloadSnapshot(camera)}>
              <Download />
              Download snapshot
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function ExportButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" onClick={onClick}>
      <Download />
      Export CSV
    </Button>
  );
}
export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="section-heading">{children}</h2>
      {action}
    </div>
  );
}
export function ViewButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick}>
      View trail <ArrowUpRight size={13} />
    </Button>
  );
}
