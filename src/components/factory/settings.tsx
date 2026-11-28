import { useState } from "react";
import { HardDrive, Cloud, Network, Save, ExternalLink, Radio, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useFactory } from "./context";
import { PageTitle, Pill } from "./common";
export function Settings() {
  const { mode, setMode } = useFactory();
  const [destination, setDestination] = useState("Local / Internal");
  const [retention, setRetention] = useState("30");
  const [snapshots, setSnapshots] = useState(true);
  const [logs, setLogs] = useState(true);
  const [saved, setSaved] = useState(false);
  const [url, setUrl] = useState("http://192.168.1.200:8000");
  const [folder, setFolder] = useState("FactoryGuard / Unit 01");
  const [path, setPath] = useState("/factoryguard/recordings");
  const [host, setHost] = useState("192.168.1.210");
  const [bridge, setBridge] = useState("Not connected");
  return (
    <>
      <PageTitle
        title="Storage & system settings"
        description="Your recordings, your infrastructure. Configured for reliability."
      >
        <Button
          onClick={() => {
            setSaved(true);
            toast.success("Configuration saved for this demo session");
          }}
        >
          <Save />
          {saved ? "Saved" : "Save changes"}
        </Button>
      </PageTitle>
      <section className="settings-section mt-7">
        <div className="flex justify-between mb-5">
          <h2 className="section-heading">Recording destination</h2>
          <Pill tone="info">Sample configuration</Pill>
        </div>
        <div className="storage-grid grid grid-cols-3 gap-4">
          {[
            {
              name: "Local / Internal",
              icon: HardDrive,
              detail: "Internal recording storage",
              status: "Active",
            },
            {
              name: "Google Drive",
              icon: Cloud,
              detail: "Cloud folder backup",
              status: "Not connected",
            },
            {
              name: "NAS",
              icon: Network,
              detail: "Network attached storage",
              status: "Not connected",
            },
          ].map((s) => (
            <div
              className={`storage-option ${destination === s.name ? "selected" : ""}`}
              key={s.name}
            >
              <div className="flex justify-between">
                <s.icon
                  className={destination === s.name ? "text-primary" : "text-muted-foreground"}
                  size={24}
                />
                <input
                  aria-label={`Use ${s.name} storage`}
                  type="radio"
                  name="destination"
                  checked={destination === s.name}
                  onChange={() => {
                    setDestination(s.name);
                    setSaved(false);
                  }}
                  className="accent-primary"
                />
              </div>
              <h3 className="text-sm font-medium">{s.name}</h3>
              <p className="text-xs text-muted-foreground">{s.detail}</p>
              <Pill tone={s.status === "Active" ? "success" : "info"}>{s.status}</Pill>
            </div>
          ))}
        </div>
        <div className="mt-6 grid md:grid-cols-2 gap-6">
          {destination === "Local / Internal" ? (
            <>
              <label>
                <span className="field-label">Recording directory</span>
                <input
                  className="field font-mono text-xs"
                  value={path}
                  onChange={(e) => {
                    setPath(e.target.value);
                    setSaved(false);
                  }}
                />
              </label>
              <div>
                <span className="field-label">Storage usage · 1.36 TB of 2 TB</span>
                <div className="usage-track mt-4">
                  <div className="usage-fill warning" />
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">68% used · Sample usage</p>
              </div>
            </>
          ) : destination === "Google Drive" ? (
            <>
              <label>
                <span className="field-label">Backup folder</span>
                <input
                  className="field"
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                />
              </label>
              <div className="flex items-end gap-3">
                <Button
                  variant="outline"
                  onClick={() =>
                    toast.info(
                      "Google Drive is not connected. A secure service connection is needed before backup can start.",
                    )
                  }
                >
                  <Cloud />
                  Connect Google Drive
                </Button>
              </div>
            </>
          ) : (
            <>
              <label>
                <span className="field-label">NAS host</span>
                <input
                  className="field font-mono"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                />
              </label>
              <label>
                <span className="field-label">Share path</span>
                <input
                  className="field font-mono"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                />
              </label>
              <div className="text-xs text-muted-foreground">
                Credentials are managed by your edge bridge, not stored in the browser.
              </div>
              <Button
                variant="outline"
                onClick={() =>
                  toast.warning(
                    "NAS cannot be reached from this demo. Configure credentials on your local edge bridge.",
                  )
                }
              >
                <Network />
                Test NAS connection
              </Button>
            </>
          )}
        </div>
      </section>
      <section className="settings-section">
        <h2 className="section-heading mb-6">Retention & capture policies</h2>
        <div className="grid md:grid-cols-3 gap-8">
          <label>
            <span className="field-label">Recording retention</span>
            <select
              className="field"
              aria-label="Recording retention"
              value={retention}
              onChange={(e) => {
                setRetention(e.target.value);
                setSaved(false);
              }}
            >
              {["7", "14", "30", "60", "90"].map((r) => (
                <option key={r} value={r}>
                  {r} days
                </option>
              ))}
            </select>
            <p className="text-[10px] text-muted-foreground mt-2">
              Older recordings are removed by the connected storage service.
            </p>
          </label>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs">Save event snapshots</span>
              <Switch
                aria-label="Save event snapshots"
                checked={snapshots}
                onCheckedChange={(v) => {
                  setSnapshots(v);
                  setSaved(false);
                }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-3">
              People, plates & material detections
            </p>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs">Keep activity logs</span>
              <Switch
                aria-label="Keep activity logs"
                checked={logs}
                onCheckedChange={(v) => {
                  setLogs(v);
                  setSaved(false);
                }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-3">
              Attendance and operational events
            </p>
          </div>
        </div>
      </section>
      <section className="settings-section">
        <div className="flex items-center justify-between mb-5">
          <h2 className="section-heading">
            <Radio className="text-primary" size={16} />
            Processing & connectivity
          </h2>
          <Pill tone="warning">{bridge}</Pill>
        </div>
        <div className="flex gap-2 mb-6">
          {["Demo", "Local / Edge Bridge"].map((m) => (
            <Button
              key={m}
              variant={mode === m ? "default" : "outline"}
              onClick={() => {
                setMode(m);
                setSaved(false);
              }}
            >
              {m === "Demo" ? <Cloud /> : <Network />}
              {m}
            </Button>
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <label>
            <span className="field-label">Edge bridge / AI service URL</span>
            <input
              className="field font-mono text-xs"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setBridge("Not connected");
                toast.warning("No edge bridge connected. The dashboard remains on sample data.");
              }}
            >
              <Radio />
              Test bridge connection
            </Button>
          </div>
          <div>
            <span className="field-label">Integration contract</span>
            <div className="border border-border bg-surface rounded-md p-4 font-mono text-[11px] leading-6 text-muted-foreground">
              POST /events
              <br />
              type: person | vehicle | material
              <br />
              camera_id · timestamp · payload
              <br />
              Stream: HLS / WebRTC via edge bridge
            </div>
          </div>
          <div className="text-xs text-muted-foreground leading-6 pt-6">
            Live camera processing is external. The edge bridge converts RTSP into
            browser-compatible streams and sends detection events. No service is connected to this
            demo.
          </div>
        </div>
      </section>
      <section className="settings-section">
        <h2 className="section-heading mb-4">System information</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 text-xs">
          {[
            { label: "Application", value: "FactoryGuard AI v1.0.0" },
            { label: "Facility", value: "David Associates · Architecture, Consultation and Construction" },
            { label: "Timezone", value: "Asia/Kolkata (IST)" },
            { label: "Data source", value: "Interactive sample data" },
          ].map((i) => (
            <div key={i.label}>
              <div className="text-muted-foreground mb-2">{i.label}</div>
              {i.value}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
