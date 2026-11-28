import { useState } from "react";
import {
  Plus,
  Camera as CameraIcon,
  Users,
  Truck,
  Boxes,
  Maximize2,
  Grid2X2,
  Grid3X3,
  Square,
  Settings2,
  Play,
  ScanLine,
  CircleAlert,
  Activity,
  ArrowUpRight,
  RefreshCw,
  Download,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Metrics, Pill, Playback, SectionTitle, downloadSnapshot } from "./common";
import { cameras as samples, events, type Camera } from "@/lib/factory/data";
export function LiveWall() {
  const { cameras, setCameras } = useFactory();
  const [layout, setLayout] = useState(2);
  const [zone, setZone] = useState("All zones");
  const [overlay, setOverlay] = useState(true);
  const [playback, setPlayback] = useState<Camera | null>(null);
  const [snapshot, setSnapshot] = useState(false);
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<Camera | null>(null);
  const [test, setTest] = useState("");
  const [focus, setFocus] = useState<string | null>(null);
  const filtered = cameras.filter(
    (c) => (zone === "All zones" || c.zone === zone) && (!focus || c.id === focus),
  );
  const online = cameras.filter((c) => c.status !== "Offline").length;
  const openEditor = (c: Camera | null) => {
    setEditing(c);
    setTest("");
    setEditor(true);
  };
  return (
    <>
      <PageTitle
        title="Live camera wall"
        description="A real-time view of your facility. Every zone, under control."
      >
        <Pill>Live monitoring</Pill>
        <Button onClick={() => openEditor(null)}>
          <Plus />
          Add camera
        </Button>
      </PageTitle>
      <Metrics
        items={[
          {
            label: "Connected cameras",
            value: `0${online}`,
            note: `${cameras.length} total · ${cameras.length - online} offline`,
            icon: "camera",
          },
          {
            label: "People on site",
            value: "42",
            note: "38 identified · 4 unidentified",
            icon: "people",
            tone: "info",
          },
          {
            label: "Vehicles today",
            value: "18",
            note: "2 currently on site",
            icon: "vehicle",
            tone: "info",
          },
          {
            label: "Bricks moved today",
            value: "24,680",
            note: "+12.4% from yesterday",
            icon: "material",
            tone: "warning",
          },
        ]}
      />
      <div className="workspace">
        <section>
          <div className="toolbar flex items-center justify-between mb-4 gap-3">
            <div className="flex items-center gap-3">
              <h2 className="section-heading">
                Camera feeds
                <span className="text-[10px] font-normal text-muted-foreground bg-muted rounded px-1.5 py-0.5">
                  {filtered.length}
                </span>
              </h2>
              <select
                className="field w-36 text-xs h-8"
                aria-label="Filter camera zone"
                value={zone}
                onChange={(e) => {
                  setZone(e.target.value);
                  setFocus(null);
                }}
              >
                {["All zones", ...new Set(cameras.map((c) => c.zone))].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={overlay ? "secondary" : "ghost"}
                onClick={() => setOverlay(!overlay)}
                className="text-[10px]"
              >
                <ScanLine />
                AI overlays{" "}
                <span className={overlay ? "text-primary" : "text-muted-foreground"}>
                  {overlay ? "On" : "Off"}
                </span>
              </Button>
              <div className="flex border border-border rounded p-0.5">
                {[
                  { n: 1, icon: Square },
                  { n: 2, icon: Grid2X2 },
                  { n: 3, icon: Grid3X3 },
                ].map((item) => (
                  <Button
                    key={item.n}
                    variant={layout === item.n ? "secondary" : "ghost"}
                    size="icon"
                    className="size-7"
                    title={`${item.n} × ${item.n} grid`}
                    aria-label={`${item.n} × ${item.n} grid`}
                    onClick={() => {
                      setLayout(item.n);
                      setFocus(null);
                    }}
                  >
                    <item.icon size={13} />
                  </Button>
                ))}
              </div>
            </div>
          </div>
          {focus && (
            <Button variant="link" className="mb-3 p-0 h-auto" onClick={() => setFocus(null)}>
              ← Back to all cameras
            </Button>
          )}
          <div className={`camera-grid layout-${focus ? 1 : layout}`}>
            {filtered
              .slice(
                0,
                focus
                  ? 1
                  : layout === 1
                    ? 1
                    : layout === 2
                      ? Math.max(6, cameras.length)
                      : Math.max(9, cameras.length),
              )
              .map((camera, index) => (
                <article className="camera-tile" key={camera.id}>
                  <div
                    className={`camera-picture ${camera.status === "Offline" ? "offline-picture" : ""}`}
                  >
                    <img src={camera.image} alt={`${camera.name} factory camera sample view`} />
                    <div className="camera-overlay-top">
                      <span className="camera-tag font-mono">
                        <span
                          className={`status-dot ${camera.status === "Offline" ? "offline" : ""}`}
                        />
                        {camera.id} <span className="opacity-60">·</span>{" "}
                        {camera.status === "Offline" ? "OFFLINE" : "LIVE"}
                      </span>
                      <span className="camera-tag font-mono text-[8px]">28-11-2026 14:32:08</span>
                    </div>
                    {camera.status === "Offline" ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                        <CameraIcon size={28} className="text-muted-foreground" />
                        <span className="text-xs">Camera offline</span>
                        <span className="text-[10px] text-muted-foreground">
                          Last seen at 14:21:03
                        </span>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-6 text-[9px]"
                          onClick={() =>
                            toast.warning(
                              "Demo camera is offline. Connect the edge bridge to retry the stream.",
                            )
                          }
                        >
                          <RefreshCw size={10} />
                          Reconnect
                        </Button>
                      </div>
                    ) : (
                      <>
                        {overlay && camera.status === "AI Active" && (
                          <>
                            <div
                              className={`detection-box ${index === 0 || index === 3 ? "truck" : ""}`}
                            />
                            <div className="camera-overlay-bottom">
                              <span className="camera-tag green">
                                <Users size={10} />
                                {camera.people} people
                              </span>
                              {camera.plate && (
                                <span className="camera-tag amber">
                                  <Truck size={10} />
                                  {camera.plate}
                                </span>
                              )}
                              {camera.count > 0 && (
                                <span className="camera-tag amber">
                                  <Boxes size={10} />
                                  {camera.count.toLocaleString()} bricks
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-2 bottom-2 size-6 bg-overlay text-foreground"
                      title={`Focus ${camera.name}`}
                      aria-label={`Focus ${camera.name}`}
                      onClick={() => setFocus(camera.id)}
                    >
                      <Maximize2 size={12} />
                    </Button>
                  </div>
                  <div className="camera-footer">
                    <div>
                      <h3>{camera.name}</h3>
                      <p>
                        {camera.zone} <span className="mx-1">·</span>{" "}
                        <span className="font-mono">{camera.ip}</span>
                      </p>
                    </div>
                    <div className="flex gap-0.5 items-center">
                      {camera.status === "AI Active" && (
                        <span className="text-primary text-[8px] mr-1 hide-mobile">✦ AI</span>
                      )}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-6 text-muted-foreground"
                        title={`Snapshot ${camera.name}`}
                        aria-label={`Snapshot ${camera.name}`}
                        onClick={() => {
                          setSnapshot(true);
                          setPlayback(camera);
                        }}
                      >
                        <CameraIcon size={12} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-6 text-muted-foreground"
                        title={`Playback ${camera.name}`}
                        aria-label={`Playback ${camera.name}`}
                        onClick={() => {
                          setSnapshot(false);
                          setPlayback(camera);
                        }}
                      >
                        <Play size={12} />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-6 text-muted-foreground"
                        title={`Edit ${camera.name}`}
                        aria-label={`Edit ${camera.name}`}
                        onClick={() => openEditor(camera)}
                      >
                        <Settings2 size={12} />
                      </Button>
                    </div>
                  </div>
                </article>
              ))}
          </div>
          <div className="summary-strip">
            <div>
              <div className="subtle-label">Today's attendance</div>
              <div className="mt-1 text-sm font-medium">
                38{" "}
                <span className="text-[10px] text-muted-foreground font-normal">/ 45 workers</span>
                <span className="float-right text-primary text-[10px]">84.4%</span>
              </div>
            </div>
            <div>
              <div className="subtle-label">Material activity</div>
              <div className="mt-1 text-sm font-medium">
                12 batches{" "}
                <span className="text-[10px] text-muted-foreground font-normal">completed</span>
              </div>
            </div>
            <div>
              <div className="subtle-label">Active alerts</div>
              <div className="mt-1 text-sm font-medium text-warning">
                2{" "}
                <span className="text-[10px] text-muted-foreground font-normal">
                  require attention
                </span>
              </div>
            </div>
          </div>
        </section>
        <aside className="events-column">
          <section>
            <SectionTitle
              action={
                <span className="pill">
                  <span className="status-dot" />
                  LIVE
                </span>
              }
            >
              Recent activity
            </SectionTitle>
            <div className="flex gap-4 text-[10px] text-muted-foreground border-b border-border pb-3">
              <span className="text-primary">All events</span>
              <span>Today, 28 Nov</span>
            </div>
            {events.map((event) => {
              const Icon =
                event.kind === "vehicle"
                  ? Truck
                  : event.kind === "alert"
                    ? CircleAlert
                    : event.kind === "material"
                      ? Boxes
                      : event.kind === "person"
                        ? Users
                        : CameraIcon;
              return (
                <div className="event-item" key={event.title}>
                  <div className={`event-icon ${event.tone}`}>
                    <Icon size={14} />
                  </div>
                  <div className="flex-1">
                    <div
                      className={`event-title ${event.tone === "warning" ? "text-warning" : ""}`}
                    >
                      {event.title}
                    </div>
                    <div className="text-[10px] text-muted-foreground leading-relaxed">
                      {event.detail}
                    </div>
                    <div className="text-[9px] font-mono text-muted-foreground mt-1.5">
                      {event.time} <span className="font-sans">· Just now</span>
                    </div>
                    {event.kind === "alert" && (
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 h-5 text-[10px] text-warning mt-1"
                        asChild
                      >
                        <Link to="/vehicles">
                          Review vehicle
                          <ArrowUpRight size={10} />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            <Button
              asChild
              variant="ghost"
              className="w-full text-[11px] text-muted-foreground mt-2"
            >
              <Link to="/playback" search={{ q: "" }}>
                View all activity
                <ArrowUpRight size={12} />
              </Link>
            </Button>
          </section>
          <section className="health-panel">
            <SectionTitle>
              <Activity size={14} className="text-primary" />
              System health
            </SectionTitle>
            <div className="space-y-4">
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Recording status</span>
                <span className="text-primary flex gap-1.5 items-center">
                  <span className="status-dot" />5 cameras recording
                </span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">AI processing</span>
                <span className="text-primary">Healthy</span>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-2">
                  <span className="text-muted-foreground">Storage usage</span>
                  <span>
                    1.36 <span className="text-muted-foreground">/ 2 TB</span>
                  </span>
                </div>
                <div className="usage-track">
                  <div className="usage-fill warning" />
                </div>
                <p className="text-[9px] text-muted-foreground mt-2">
                  68% used · ~12 days remaining
                </p>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Retention policy</span>
                <span>30 days</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">NVR connection</span>
                <Pill>Connected</Pill>
              </div>
            </div>
            <Button variant="outline" size="sm" className="w-full mt-5 text-[10px]" asChild>
              <Link to="/settings">
                <Settings2 size={12} />
                Manage system
              </Link>
            </Button>
          </section>
        </aside>
      </div>
      <Playback camera={playback} onClose={() => setPlayback(null)} snapshot={snapshot} />
      <Dialog open={editor} onOpenChange={setEditor}>
        <DialogContent>
          <DialogTitle>{editing ? "Edit camera" : "Add camera"}</DialogTitle>
          <DialogDescription>Camera configuration · Demo workspace</DialogDescription>
          <form
            key={editing?.id ?? "new"}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const source = samples[0];
              if (!source) return;
              const next: Camera = {
                ...(editing ?? source),
                id: editing?.id ?? `CAM-${String(cameras.length + 1).padStart(2, "0")}`,
                name: String(data.get("name")),
                zone: String(data.get("zone")),
                ip: String(data.get("ip")),
                status: String(data.get("status")) as Camera["status"],
              };
              setCameras((list) =>
                editing ? list.map((c) => (c.id === editing.id ? next : c)) : [...list, next],
              );
              setEditor(false);
              toast.success(
                editing ? "Camera updated for this demo session" : "Camera added to demo wall",
              );
            }}
          >
            <label className="block">
              <span className="field-label">Camera name</span>
              <input
                className="field"
                name="name"
                required
                defaultValue={editing?.name ?? ""}
                placeholder="e.g. Packing Area"
              />
            </label>
            <label className="block">
              <span className="field-label">Zone</span>
              <input
                className="field"
                name="zone"
                required
                defaultValue={editing?.zone ?? ""}
                placeholder="e.g. Production Zone"
              />
            </label>
            <label className="block">
              <span className="field-label">Static IP / stream URL</span>
              <input
                className="field"
                name="ip"
                required
                defaultValue={editing?.ip ?? ""}
                placeholder="192.168.1.107 or https://..."
              />
            </label>
            <label className="block">
              <span className="field-label">Status</span>
              <select className="field" name="status" defaultValue={editing?.status ?? "Online"}>
                <option>Online</option>
                <option>AI Active</option>
                <option>Offline</option>
              </select>
            </label>
            <div className="flex justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setTest("Demo validation complete. Live connectivity requires an edge bridge.")
                }
              >
                <Activity />
                Test connection
              </Button>
              <Button type="submit">{editing ? "Save changes" : "Add camera"}</Button>
            </div>
            {test && <p className="text-xs text-warning">{test}</p>}
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
