import { useState } from "react";
import { Boxes, ArrowUpRight, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFactory } from "./context";
import { PageTitle, Metrics, Pill, ExportButton, Playback, EmptyState } from "./common";
import { materialEvents, downloadCsv, type Camera } from "@/lib/factory/data";
export function Materials() {
  const { cameras } = useFactory();
  const [material, setMaterial] = useState("All materials");
  const [zone, setZone] = useState("All zones");
  const [shift, setShift] = useState("All shifts");
  const [from, setFrom] = useState("2026-11-28");
  const [to, setTo] = useState("2026-11-28");
  const [camera, setCamera] = useState<Camera | null>(null);
  const filtered = materialEvents.filter(
    (e) =>
      (material === "All materials" || e.material === material) &&
      (zone === "All zones" || e.zone === zone) &&
      (shift === "All shifts" || e.shift === shift) &&
      e.date >= from &&
      e.date <= to,
  );
  const total = filtered
    .filter((e) => e.material === "Bricks")
    .reduce((sum, e) => sum + e.quantity, 0);
  return (
    <>
      <PageTitle
        title="Materials & counting"
        description="From production to dispatch. Every brick, every batch, counted."
      >
        <ExportButton
          onClick={() =>
            downloadCsv(
              "factory-material-report",
              [
                "Batch",
                "Material",
                "Quantity",
                "Vehicle",
                "Zone",
                "Activity",
                "Date",
                "Time",
                "Shift",
              ],
              filtered.map((e) => [
                e.id,
                e.material,
                e.quantity,
                e.vehicle,
                e.zone,
                e.activity,
                e.date,
                e.time,
                e.shift,
              ]),
            )
          }
        />
      </PageTitle>
      <Metrics
        items={[
          {
            label: "Bricks moved today",
            value: "24,680",
            note: "+12.4% from yesterday",
            icon: "material",
            tone: "warning",
          },
          {
            label: "Bricks produced",
            value: "32,400",
            note: "Day shift · 6 active batches",
            icon: "material",
          },
          {
            label: "Pallets dispatched",
            value: "124",
            note: "Across 12 trips",
            icon: "vehicle",
            tone: "info",
          },
          {
            label: "Counting accuracy",
            value: "99.2%",
            note: "AI detection confidence",
            icon: "camera",
          },
        ]}
      />
      <div className="grid md:grid-cols-[2fr_1fr] gap-7 mb-7">
        <section className="border-t border-border pt-5">
          <div className="flex justify-between">
            <h2 className="section-heading">
              <Boxes size={16} className="text-primary" />
              Brick movement · செங்கல்
            </h2>
            <span className="subtle-label">Today · Hourly</span>
          </div>
          <div className="chart-bars">
            {Array.from({ length: 12 }, (_, i) => (
              <div
                key={i}
                className={`chart-bar chart-bar-${i + 1}`}
                title={`${i + 6}:00 — ${[980, 1440, 1200, 2050, 1720, 2440, 1970, 2660, 2240, 1880, 1440, 1080][i]} bricks`}
              />
            ))}
          </div>
          <div className="flex justify-between font-mono text-[9px] text-muted-foreground mt-2">
            <span>06:00</span>
            <span>09:00</span>
            <span>12:00</span>
            <span>15:00</span>
            <span>18:00</span>
          </div>
        </section>
        <section className="border-t border-border pt-5">
          <h2 className="section-heading mb-6">Movement by zone</h2>
          {[
            { zone: "Loading Bay", count: "16,800", tone: "" },
            { zone: "Molding Yard", count: "5,240", tone: "info" },
            { zone: "Dispatch Area", count: "2,640", tone: "warning" },
          ].map((item) => (
            <div className="mb-5" key={item.zone}>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-muted-foreground">{item.zone}</span>
                <span className="font-mono">{item.count}</span>
              </div>
              <div className="usage-track">
                <div className={`usage-fill ${item.tone}`} />
              </div>
            </div>
          ))}
        </section>
      </div>
      <div className="toolbar flex justify-between flex-wrap gap-3 items-center">
        <h2 className="section-heading">Batch & trip reports</h2>
        <div className="flex flex-wrap gap-2">
          <label className="flex items-center gap-2 text-[10px] text-muted-foreground">
            From
            <input
              aria-label="Report start date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="field w-32 text-[10px]"
            />
          </label>
          <label className="flex items-center gap-2 text-[10px] text-muted-foreground">
            To
            <input
              aria-label="Report end date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="field w-32 text-[10px]"
            />
          </label>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 mt-4">
        {[
          {
            label: "Material filter",
            value: material,
            set: setMaterial,
            options: ["All materials", "Bricks", "Pallets", "Raw goods"],
          },
          {
            label: "Material zone",
            value: zone,
            set: setZone,
            options: [
              "All zones",
              "Loading Bay",
              "Molding Yard",
              "Dispatch Area",
              "Raw Material Zone",
            ],
          },
          {
            label: "Report shift",
            value: shift,
            set: setShift,
            options: ["All shifts", "Day", "Night"],
          },
        ].map((f) => (
          <select
            key={f.label}
            aria-label={f.label}
            className="field w-40 text-xs"
            value={f.value}
            onChange={(e) => f.set(e.target.value)}
          >
            {f.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ))}
        <span className="ml-auto text-xs text-muted-foreground self-center">
          {filtered.length} events ·{" "}
          <span className="text-primary font-mono">{total.toLocaleString()}</span> bricks
        </span>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {[
                "Batch / trip",
                "Material",
                "Count",
                "Vehicle",
                "Zone",
                "Activity",
                "Timestamp",
                "",
              ].map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr key={e.id}>
                <td className="font-mono text-muted-foreground">{e.id}</td>
                <td className="font-medium">{e.material}</td>
                <td className="font-mono text-primary">
                  {e.quantity.toLocaleString()}
                  <span className="text-[10px] text-muted-foreground ml-1">
                    {e.material === "Raw goods" ? "tons" : "items"}
                  </span>
                </td>
                <td className="font-mono text-xs">{e.vehicle}</td>
                <td>{e.zone}</td>
                <td>
                  <Pill tone={e.activity === "Produced" ? "success" : "info"}>{e.activity}</Pill>
                </td>
                <td className="font-mono text-xs">
                  {e.time}
                  <p className="text-[9px] text-muted-foreground mt-1">
                    {e.date} · {e.shift}
                  </p>
                </td>
                <td>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={`View batch ${e.id}`}
                    aria-label={`View batch ${e.id}`}
                    onClick={() => setCamera(cameras.find((c) => c.name === e.zone) ?? null)}
                  >
                    <ArrowUpRight />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!filtered.length && (
          <EmptyState text="No material events for this date range and filters." />
        )}
      </div>
      <Playback camera={camera} onClose={() => setCamera(null)} />
    </>
  );
}
