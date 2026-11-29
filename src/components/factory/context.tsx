import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getFactoryData } from "@/lib/factory/factory.functions";
import {
  emptySettings,
  localDate,
  localTime,
  type Camera,
  type DetectionEvent,
  type FactoryData,
  type MaterialEvent,
  type Nvr,
  type Vehicle,
  type Worker,
} from "@/lib/factory/data";

type FactoryState = FactoryData & {
  loading: boolean;
  error: string;
  mode: "Live";
  refresh: () => Promise<void>;
};
const FactoryContext = createContext<FactoryState | null>(null);
export function FactoryProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<FactoryData>({ cameras: [], nvrs: [], workers: [], vehicles: [], materials: [], events: [], settings: emptySettings });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      setError("");
      const result = await getFactoryData();
      const cameraById = new Map(result.cameras.map((camera) => [camera.id, camera]));
      const today = localDate(new Date().toISOString());
      const cameras: Camera[] = result.cameras.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        zone: row.zone,
        nvrId: row.nvr_id,
        streamUrl: row.stream_url ?? "",
        snapshotUrl: row.snapshot_url ?? "",
        aiEnabled: row.ai_enabled,
        status: row.status as Camera["status"],
        brand: row.brand as Camera["brand"],
        ipAddress: row.ip_address ?? "",
        username: row.username ?? "",
        channel: row.channel,
      }));
      const nvrs: Nvr[] = result.nvrs.map((row) => ({
        id: row.id,
        name: row.name,
        kind: row.kind as Nvr["kind"],
        baseUrl: row.base_url,
        username: row.username ?? "",
        channels: row.channels,
        status: row.status as Nvr["status"],
        lastError: row.last_error ?? "",
        lastCheckedAt: row.last_checked_at,
      }));
      const events: DetectionEvent[] = result.events.map((row) => ({
        id: row.id,
        cameraId: row.camera_id,
        workerId: row.worker_id,
        vehicleId: row.vehicle_id,
        type: row.type as DetectionEvent["type"],
        title: row.title,
        details: row.details ?? "",
        confidence: row.confidence,
        snapshotUrl: row.snapshot_url ?? "",
        occurredAt: row.occurred_at,
        payload: typeof row.payload === "object" && row.payload !== null && !Array.isArray(row.payload) ? row.payload : {},
      }));
      const workers: Worker[] = result.workers.map((row) => {
        const own = events.filter((event) => event.workerId === row.id);
        const todays = own.filter((event) => localDate(event.occurredAt) === today);
        const latest = own[0];
        const first = todays.at(-1);
        return {
          id: row.id,
          code: row.worker_code,
          name: row.name,
          role: row.role,
          shift: row.shift,
          checkIn: first ? localTime(first.occurredAt).slice(0, 5) : "",
          lastSeen: latest ? localTime(latest.occurredAt).slice(0, 5) : "",
          status: todays.length && row.status === "Absent" ? "Present" : row.status,
          zone: latest?.cameraId ? cameraById.get(latest.cameraId)?.name ?? "—" : "—",
          photo: row.reference_photo ?? "",
        };
      });
      const vehicles: Vehicle[] = result.vehicles.map((row) => {
        const own = events.filter((event) => event.vehicleId === row.id);
        return {
          id: row.id,
          plate: row.plate,
          type: row.type,
          vendor: row.vendor,
          purpose: row.purpose,
          time: own[0] ? localTime(own[0].occurredAt) : "—",
          visits: own.length,
          status: row.status,
        };
      });
      const materials: MaterialEvent[] = result.materials.map((row) => ({
        id: row.id,
        batch: row.batch_code,
        material: row.material,
        quantity: Number(row.quantity),
        unit: row.unit,
        vehicle: result.vehicles.find((vehicle) => vehicle.id === row.vehicle_id)?.plate ?? "—",
        cameraId: row.camera_id,
        zone: row.camera_id ? cameraById.get(row.camera_id)?.name ?? "Unknown camera" : "Manual entry",
        activity: row.activity,
        occurredAt: row.occurred_at,
        date: localDate(row.occurred_at),
        time: localTime(row.occurred_at),
        shift: row.shift,
      }));
      setData({
        cameras,
        nvrs,
        workers,
        vehicles,
        materials,
        events,
        settings: result.settings ? {
          recordingDestination: result.settings.recording_destination,
          recordingPath: result.settings.recording_path,
          retentionDays: result.settings.retention_days,
          saveSnapshots: result.settings.save_snapshots,
          keepLogs: result.settings.keep_logs,
          aiModel: result.settings.ai_model,
        } : emptySettings,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load FactoryGuard data");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <FactoryContext.Provider value={{ ...data, loading, error, mode: "Live", refresh }}>{children}</FactoryContext.Provider>;
}
export function useFactory() {
  const value = useContext(FactoryContext);
  if (!value) throw new Error("Factory provider is required");
  return value;
}
