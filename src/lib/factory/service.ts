import type { Camera, Worker, Vehicle } from "./data";
export type DetectionEvent = {
  id: string;
  camera_id: string;
  timestamp: string;
  type: "person" | "vehicle" | "material";
  payload: {
    worker_id?: string;
    plate?: string;
    material?: string;
    quantity?: number;
    confidence?: number;
    snapshot_url?: string;
  };
};
/** Implement this boundary when connecting a factory's external processing bridge. */
export interface FactoryService {
  listCameras(): Promise<Camera[]>;
  listWorkers(): Promise<Worker[]>;
  listVehicles(): Promise<Vehicle[]>;
  saveCamera(camera: Camera): Promise<Camera>;
  enrollWorker(worker: Worker, referencePhoto?: File): Promise<Worker>;
  registerVehicle(vehicle: Vehicle): Promise<Vehicle>;
  getPersonTrail(workerId: string, date: string): Promise<DetectionEvent[]>;
  subscribe(onEvent: (event: DetectionEvent) => void): () => void;
  testCamera(cameraId: string): Promise<{ online: boolean; message: string }>;
}
