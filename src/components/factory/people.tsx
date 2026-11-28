import { useState } from "react";
import { Plus, UserRound, Upload, ScanFace, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useFactory } from "./context";
import {
  PageTitle,
  Metrics,
  SearchField,
  Pill,
  ExportButton,
  EmptyState,
  ViewButton,
} from "./common";
import { workedHours, filterRecords, downloadCsv, type Worker } from "@/lib/factory/data";
export function People() {
  const { workers, setWorkers } = useFactory();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [tab, setTab] = useState("Attendance");
  const [enroll, setEnroll] = useState(false);
  const [unknown, setUnknown] = useState(false);
  const [photo, setPhoto] = useState("");
  const [error, setError] = useState("");
  const [date, setDate] = useState("2026-11-28");
  const [assigning, setAssigning] = useState(false);
  const filtered = filterRecords(workers, query, ["name", "id", "role"]).filter(
    (w) =>
      (status === "All statuses" || w.status === status) &&
      (tab !== "Attendance" || date === "2026-11-28"),
  );
  return (
    <>
      <PageTitle
        title="People & attendance"
        description="Know who's on site. Track every shift, across every zone."
      >
        <ExportButton
          onClick={() =>
            downloadCsv(
              "factory-attendance",
              ["Worker ID", "Name", "Role", "Shift", "Check in", "Last seen", "Hours", "Status"],
              filtered.map((w) => [
                w.id,
                w.name,
                w.role,
                w.shift,
                w.checkIn,
                w.lastSeen,
                workedHours(w.checkIn, w.lastSeen),
                w.status,
              ]),
            )
          }
        />
        <Button
          onClick={() => {
            setEnroll(true);
            setPhoto("");
            setError("");
            setAssigning(false);
          }}
        >
          <Plus />
          Enroll worker
        </Button>
      </PageTitle>
      <Metrics
        items={[
          { label: "Present today", value: "38 / 45", note: "84.4% attendance", icon: "people" },
          {
            label: "Late arrivals",
            value: "03",
            note: "Day shift · after 08:00",
            icon: "clock",
            tone: "warning",
          },
          {
            label: "Average active hours",
            value: "6h 24m",
            note: "Day shift in progress",
            icon: "clock",
            tone: "info",
          },
          {
            label: "Unidentified people",
            value: unknown ? "03" : "04",
            note: "Reference profile needed",
            icon: "people",
            tone: "warning",
          },
        ]}
      />
      <div className="flex border-b border-border gap-5 mb-5">
        {["Attendance", "Worker directory", "Unknown detections"].map((t) => (
          <Button
            key={t}
            variant="ghost"
            onClick={() => setTab(t)}
            className={`rounded-none px-0 pb-4 h-auto text-xs ${tab === t ? "border-b-2 border-primary text-primary" : "text-muted-foreground"}`}
          >
            {t}
            {t === "Unknown detections" && (
              <span className="pill warning">{unknown ? "3" : "4"}</span>
            )}
          </Button>
        ))}
      </div>
      <div className="toolbar flex items-center justify-between gap-4">
        <SearchField value={query} onChange={setQuery} placeholder="Search worker name or ID..." />
        <div className="flex gap-3">
          <input
            aria-label="Attendance date"
            type="date"
            value={date}
            max="2026-11-28"
            className="field w-36 text-xs"
            onChange={(e) => setDate(e.target.value)}
          />
          <select
            className="field w-36 text-xs"
            aria-label="Attendance status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["All statuses", "Present", "Late", "Absent", "Overtime"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      {tab === "Unknown detections" ? (
        <div className="mt-6 grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4]
            .filter((n) => !unknown || n !== 1)
            .map((n) => (
              <div className="border border-border rounded-md p-5 flex gap-4" key={n}>
                <div className="size-16 bg-muted flex items-center justify-center rounded">
                  <ScanFace className="text-warning" size={30} />
                </div>
                <div className="flex-1">
                  <Pill tone="warning">Unidentified Person #{n}</Pill>
                  <p className="text-xs mt-2">Main Gate · 14:2{n}:08</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      setEnroll(true);
                      setPhoto("");
                      setError("");
                      setAssigning(true);
                    }}
                  >
                    Assign profile
                  </Button>
                </div>
              </div>
            ))}
        </div>
      ) : tab === "Worker directory" ? (
        <div className="grid md:grid-cols-3 sm:grid-cols-2 gap-4 mt-6">
          {filtered.map((w) => (
            <div className="border border-border rounded-md bg-card p-5" key={w.id}>
              <div className="flex items-center gap-3">
                <div className="size-11 bg-secondary rounded-full grid place-items-center overflow-hidden">
                  {w.photo ? (
                    <img className="size-full object-cover" src={w.photo} alt={w.name} />
                  ) : (
                    <UserRound className="text-muted-foreground" size={22} />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-medium">{w.name}</h3>
                  <p className="text-xs text-muted-foreground mt-1">Worker #{w.id}</p>
                </div>
              </div>
              <div className="text-xs text-muted-foreground mt-4">
                {w.role}
                <p className="mt-2">{w.shift}</p>
              </div>
              <div className="flex justify-between items-center mt-4">
                <Pill
                  tone={
                    w.status === "Absent"
                      ? "offline"
                      : w.status === "Present"
                        ? "success"
                        : "warning"
                  }
                >
                  {w.status}
                </Pill>
                <ViewButton onClick={() => navigate({ to: "/playback", search: { q: w.name } })} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  "Worker",
                  "Role / Shift",
                  "Check-in",
                  "Last seen",
                  "Active hours",
                  "Current zone",
                  "Status",
                  "",
                ].map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((w) => (
                <tr key={w.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="size-8 rounded-full bg-secondary grid place-items-center text-[10px]">
                        {w.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </div>
                      <div className="font-medium">
                        {w.name}
                        <p className="text-[10px] text-muted-foreground font-mono mt-1">
                          WRK-{w.id}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    {w.role}
                    <div className="text-[10px] text-muted-foreground mt-1">{w.shift}</div>
                  </td>
                  <td className="font-mono">{w.checkIn || "—"}</td>
                  <td className="font-mono">{w.lastSeen || "—"}</td>
                  <td className="font-mono">{workedHours(w.checkIn, w.lastSeen)}</td>
                  <td className="text-muted-foreground">{w.zone}</td>
                  <td>
                    <Pill
                      tone={
                        w.status === "Absent"
                          ? "offline"
                          : w.status === "Present"
                            ? "success"
                            : "warning"
                      }
                    >
                      {w.status}
                    </Pill>
                  </td>
                  <td>
                    <ViewButton
                      onClick={() => navigate({ to: "/playback", search: { q: w.name } })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && <EmptyState text="No workers match your search." />}
        </div>
      )}
      <p className="text-[10px] text-muted-foreground mt-4">
        {filtered.length} workers · Sample records for 28 Nov 2026
      </p>
      <Dialog open={enroll} onOpenChange={setEnroll}>
        <DialogContent className="max-h-[90vh] overflow-auto">
          <DialogTitle>Enroll worker</DialogTitle>
          <DialogDescription>Reference profile · Demo enrollment</DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const id = String(data.get("id"));
              if (workers.some((w) => w.id === id)) {
                setError("This worker ID is already enrolled.");
                return;
              }
              const worker: Worker = {
                id,
                name: String(data.get("name")),
                role: String(data.get("role")),
                shift: String(data.get("shift")),
                checkIn: "",
                lastSeen: "",
                status: "Absent",
                zone: "—",
                photo,
              };
              setWorkers((list) => [...list, worker]);
              if (assigning) setUnknown(true);
              setEnroll(false);
              toast.success("Worker enrolled in demo directory");
            }}
          >
            <label className="flex items-center justify-center flex-col gap-2 border border-dashed border-border rounded-md h-28 cursor-pointer overflow-hidden">
              {photo ? (
                <img src={photo} className="h-full object-contain" alt="Reference photo preview" />
              ) : (
                <>
                  <Upload size={22} className="text-primary" />
                  <span className="text-xs text-muted-foreground">Upload reference photo</span>
                </>
              )}
              <input
                aria-label="Worker reference photo"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === "string") setPhoto(reader.result);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
            <div className="grid grid-cols-2 gap-4">
              <label>
                <span className="field-label">Worker ID</span>
                <input className="field" name="id" placeholder="109" required />
              </label>
              <label>
                <span className="field-label">Full name</span>
                <input className="field" name="name" required placeholder="Worker name" />
              </label>
            </div>
            <label className="block">
              <span className="field-label">Role</span>
              <input className="field" name="role" required placeholder="e.g. Kiln operator" />
            </label>
            <label className="block">
              <span className="field-label">Shift</span>
              <select className="field" name="shift">
                <option>Day · 08:00–17:00</option>
                <option>Night · 20:00–08:00</option>
              </select>
            </label>
            {error && <p className="text-destructive text-xs">{error}</p>}
            <Button type="submit" className="w-full">
              <Users />
              Enroll worker
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
