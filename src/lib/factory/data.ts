export type CameraStatus = "AI Active" | "Online" | "Offline";
export type Camera = {
  id: string;
  code: string;
  name: string;
  zone: string;
  nvrId: string | null;
  streamUrl: string;
  snapshotUrl: string;
  aiEnabled: boolean;
  status: CameraStatus;
  brand: Nvr["kind"];
  ipAddress: string;
  username: string;
  channel: number | null;
};
export type Nvr = {
  id: string;
  name: string;
  kind: "hikvision" | "hifocus" | "cpplus" | "frigate" | "go2rtc" | "generic";
  baseUrl: string;
  username: string;
  channels: number;
  status: "Online" | "Offline" | "Untested";
  lastError: string;
  lastCheckedAt: string | null;
};
export type Worker = {
  id: string;
  code: string;
  name: string;
  role: string;
  shift: string;
  checkIn: string;
  lastSeen: string;
  status: string;
  zone: string;
  photo: string;
};
export type Vehicle = {
  id: string;
  plate: string;
  type: string;
  vendor: string;
  purpose: string;
  time: string;
  visits: number;
  status: string;
};
export type MaterialEvent = {
  id: string;
  batch: string;
  material: string;
  quantity: number;
  unit: string;
  vehicle: string;
  cameraId: string | null;
  zone: string;
  activity: string;
  occurredAt: string;
  date: string;
  time: string;
  shift: string;
};
export type DetectionEvent = {
  id: string;
  cameraId: string | null;
  workerId: string | null;
  vehicleId: string | null;
  type: "person" | "vehicle" | "material" | "system";
  title: string;
  details: string;
  confidence: number | null;
  snapshotUrl: string;
  occurredAt: string;
  payload: Record<string, unknown>;
};
export type SystemSettings = {
  recordingDestination: string;
  recordingPath: string;
  retentionDays: number;
  saveSnapshots: boolean;
  keepLogs: boolean;
  aiModel: string;
};
export type FactoryData = {
  cameras: Camera[];
  nvrs: Nvr[];
  workers: Worker[];
  vehicles: Vehicle[];
  materials: MaterialEvent[];
  events: DetectionEvent[];
  settings: SystemSettings;
};
export const emptySettings: SystemSettings = {
  recordingDestination: "Local / Internal",
  recordingPath: "/factoryguard/recordings",
  retentionDays: 30,
  saveSnapshots: true,
  keepLogs: true,
  aiModel: "openai/gpt-6-astra",
};
export function workedHours(start: string, end: string) {
  if (!start || !end) return "—";
  const [sh = 0, sm = 0] = start.split(":").map(Number);
  const [eh = 0, em = 0] = end.split(":").map(Number);
  const minutes = (eh * 60 + em - sh * 60 - sm + 1440) % 1440;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}
export function filterRecords<T>(rows: T[], query: string, fields: (keyof T)[]) {
  const q = query.trim().toLowerCase();
  return rows.filter((row) => fields.some((key) => String(row[key]).toLowerCase().includes(q)));
}
export function csvContent(headers: string[], rows: (string | number)[][]) {
  return [headers, ...rows]
    .map((row) => row.map((value) => '"' + String(value).replaceAll('"', '""') + '"').join(","))
    .join("\r\n");
}
export function downloadCsv(name: string, headers: string[], rows: (string | number)[][]) {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csvContent(headers, rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  URL.revokeObjectURL(url);
}
export function localTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(value));
}
export function localDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}
export function pageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | FactoryGuard AI` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | FactoryGuard AI` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}

/** A camera whose picture the server fetches with the saved login (NVR channel or direct IP camera). */
export function hasDeviceSource(camera: Pick<Camera, "nvrId" | "channel" | "ipAddress">) {
  return Boolean((camera.nvrId && camera.channel) || camera.ipAddress);
}

/** True only for addresses a browser can play as video (HLS .m3u8, MP4, WebM); a camera's own web page is not one. */
export function isPlayableStreamUrl(url: string) {
  const value = url.trim();
  if (!value || value.includes("#")) return false;
  if (/^\/api\/camera-bridge\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/stream\.m3u8$/i.test(value)) return true;
  try {
    const { protocol, pathname } = new URL(value);
    return /^https?:$/.test(protocol) && /\.(m3u8|mp4|webm)$/i.test(pathname);
  } catch {
    return false;
  }
}
