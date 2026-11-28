import cam1 from "@/assets/factory-camera-1.asset.json";
import cam2 from "@/assets/factory-camera-2.asset.json";
import cam3 from "@/assets/factory-camera-3.asset.json";
import cam4 from "@/assets/factory-camera-4.asset.json";
import cam5 from "@/assets/factory-camera-5.asset.json";
import cam6 from "@/assets/factory-camera-6.asset.json";
export type Camera = {
  id: string;
  name: string;
  zone: string;
  ip: string;
  status: "AI Active" | "Online" | "Offline";
  image: string;
  people: number;
  plate: string;
  count: number;
};
export const cameras: Camera[] = [
  {
    id: "CAM-01",
    name: "Main Gate",
    zone: "Entry & Exit",
    ip: "192.168.1.101",
    status: "AI Active",
    image: cam1.url,
    people: 3,
    plate: "TN 54 AB 4821",
    count: 0,
  },
  {
    id: "CAM-02",
    name: "Kiln Area",
    zone: "Production Zone",
    ip: "192.168.1.102",
    status: "AI Active",
    image: cam2.url,
    people: 8,
    plate: "",
    count: 0,
  },
  {
    id: "CAM-03",
    name: "Molding Yard",
    zone: "Production Zone",
    ip: "192.168.1.103",
    status: "AI Active",
    image: cam3.url,
    people: 12,
    plate: "",
    count: 1240,
  },
  {
    id: "CAM-04",
    name: "Loading Bay",
    zone: "Logistics Zone",
    ip: "192.168.1.104",
    status: "AI Active",
    image: cam4.url,
    people: 5,
    plate: "TN 28 CX 9034",
    count: 2400,
  },
  {
    id: "CAM-05",
    name: "Raw Material Zone",
    zone: "Storage Zone",
    ip: "192.168.1.105",
    status: "Online",
    image: cam5.url,
    people: 2,
    plate: "",
    count: 0,
  },
  {
    id: "CAM-06",
    name: "Dispatch Area",
    zone: "Logistics Zone",
    ip: "192.168.1.106",
    status: "Offline",
    image: cam6.url,
    people: 0,
    plate: "",
    count: 0,
  },
];
export type Worker = {
  id: string;
  name: string;
  role: string;
  shift: string;
  checkIn: string;
  lastSeen: string;
  status: string;
  zone: string;
  photo: string;
};
export const workers: Worker[] = [
  {
    id: "101",
    name: "Ramesh Kumar",
    role: "Kiln operator",
    shift: "Day · 08:00–17:00",
    checkIn: "07:52",
    lastSeen: "14:32",
    status: "Present",
    zone: "Kiln Area",
    photo: "",
  },
  {
    id: "102",
    name: "Suresh Babu",
    role: "Loading supervisor",
    shift: "Day · 08:00–17:00",
    checkIn: "07:48",
    lastSeen: "14:30",
    status: "Present",
    zone: "Loading Bay",
    photo: "",
  },
  {
    id: "103",
    name: "Lakshmi Devi",
    role: "Quality inspector",
    shift: "Day · 08:00–17:00",
    checkIn: "08:12",
    lastSeen: "14:28",
    status: "Late",
    zone: "Molding Yard",
    photo: "",
  },
  {
    id: "104",
    name: "Murugan S",
    role: "Machine operator",
    shift: "Day · 08:00–17:00",
    checkIn: "07:55",
    lastSeen: "14:31",
    status: "Present",
    zone: "Molding Yard",
    photo: "",
  },
  {
    id: "105",
    name: "Arun Prakash",
    role: "Dispatch assistant",
    shift: "Day · 08:00–17:00",
    checkIn: "08:05",
    lastSeen: "14:25",
    status: "Late",
    zone: "Main Gate",
    photo: "",
  },
  {
    id: "106",
    name: "Selvi R",
    role: "Material handler",
    shift: "Day · 08:00–17:00",
    checkIn: "07:50",
    lastSeen: "14:29",
    status: "Present",
    zone: "Raw Material Zone",
    photo: "",
  },
  {
    id: "107",
    name: "Karthik M",
    role: "Security officer",
    shift: "Night · 20:00–08:00",
    checkIn: "20:00",
    lastSeen: "08:15",
    status: "Overtime",
    zone: "Main Gate",
    photo: "",
  },
  {
    id: "108",
    name: "Vijay Raj",
    role: "Forklift operator",
    shift: "Day · 08:00–17:00",
    checkIn: "",
    lastSeen: "",
    status: "Absent",
    zone: "—",
    photo: "",
  },
];
export type Vehicle = {
  plate: string;
  type: string;
  vendor: string;
  purpose: string;
  time: string;
  visits: number;
  status: string;
};
export const vehicles: Vehicle[] = [
  {
    plate: "TN 54 AB 4821",
    type: "Heavy truck",
    vendor: "Sri Amman Transport",
    purpose: "Brick collection",
    time: "14:32",
    visits: 24,
    status: "On site",
  },
  {
    plate: "TN 28 CX 9034",
    type: "Heavy truck",
    vendor: "Raja Logistics",
    purpose: "Brick loading",
    time: "13:45",
    visits: 16,
    status: "Loading",
  },
  {
    plate: "TN 30 BK 7712",
    type: "Mini truck",
    vendor: "Unknown vehicle",
    purpose: "Unassigned",
    time: "14:24",
    visits: 1,
    status: "Unknown",
  },
  {
    plate: "TN 52 AZ 1188",
    type: "Tipper",
    vendor: "Salem Aggregates",
    purpose: "Raw material delivery",
    time: "12:18",
    visits: 42,
    status: "Departed",
  },
  {
    plate: "TN 27 CL 5506",
    type: "Pickup",
    vendor: "Kumar Construction",
    purpose: "Pallet collection",
    time: "11:32",
    visits: 8,
    status: "Departed",
  },
];
export const materialEvents = [
  {
    id: "B-2048",
    material: "Bricks",
    quantity: 2400,
    vehicle: "TN 28 CX 9034",
    zone: "Loading Bay",
    activity: "Loaded",
    time: "14:28",
    date: "2026-11-28",
    shift: "Day",
  },
  {
    id: "B-2047",
    material: "Bricks",
    quantity: 1240,
    vehicle: "—",
    zone: "Molding Yard",
    activity: "Produced",
    time: "14:20",
    date: "2026-11-28",
    shift: "Day",
  },
  {
    id: "B-2046",
    material: "Bricks",
    quantity: 3600,
    vehicle: "TN 54 AB 4821",
    zone: "Loading Bay",
    activity: "Loaded",
    time: "13:52",
    date: "2026-11-28",
    shift: "Day",
  },
  {
    id: "B-2045",
    material: "Pallets",
    quantity: 24,
    vehicle: "TN 27 CL 5506",
    zone: "Dispatch Area",
    activity: "Moved",
    time: "12:40",
    date: "2026-11-28",
    shift: "Day",
  },
  {
    id: "B-2044",
    material: "Raw goods",
    quantity: 18,
    vehicle: "TN 52 AZ 1188",
    zone: "Raw Material Zone",
    activity: "Unloaded",
    time: "12:18",
    date: "2026-11-28",
    shift: "Day",
  },
  {
    id: "B-2043",
    material: "Bricks",
    quantity: 2800,
    vehicle: "TN 28 CX 9034",
    zone: "Loading Bay",
    activity: "Loaded",
    time: "10:45",
    date: "2026-11-28",
    shift: "Day",
  },
  {
    id: "B-2042",
    material: "Bricks",
    quantity: 4200,
    vehicle: "TN 54 AB 4821",
    zone: "Loading Bay",
    activity: "Loaded",
    time: "22:40",
    date: "2026-11-27",
    shift: "Night",
  },
];
export const events = [
  {
    title: "Vehicle detected",
    detail: "TN 54 AB 4821 · Main Gate",
    time: "14:32:08",
    kind: "vehicle",
    tone: "info",
  },
  {
    title: "Unknown vehicle detected",
    detail: "TN 30 BK 7712 · Main Gate",
    time: "14:24:42",
    kind: "alert",
    tone: "warning",
  },
  {
    title: "Brick loading completed",
    detail: "2,400 bricks · Loading Bay",
    time: "14:28:15",
    kind: "material",
    tone: "success",
  },
  {
    title: "Worker identified",
    detail: "Ramesh Kumar · Kiln Area",
    time: "14:27:36",
    kind: "person",
    tone: "success",
  },
  {
    title: "Camera connection lost",
    detail: "CAM-06 · Dispatch Area",
    time: "14:21:03",
    kind: "camera",
    tone: "warning",
  },
];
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
