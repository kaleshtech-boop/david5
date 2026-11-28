import { createContext, useContext, useState, type ReactNode } from "react";
import {
  cameras as sampleCameras,
  workers as sampleWorkers,
  vehicles as sampleVehicles,
  type Camera,
  type Worker,
  type Vehicle,
} from "@/lib/factory/data";
type FactoryState = {
  cameras: Camera[];
  setCameras: React.Dispatch<React.SetStateAction<Camera[]>>;
  workers: Worker[];
  setWorkers: React.Dispatch<React.SetStateAction<Worker[]>>;
  vehicles: Vehicle[];
  setVehicles: React.Dispatch<React.SetStateAction<Vehicle[]>>;
  mode: string;
  setMode: React.Dispatch<React.SetStateAction<string>>;
};
const FactoryContext = createContext<FactoryState | null>(null);
export function FactoryProvider({ children }: { children: ReactNode }) {
  const [cameras, setCameras] = useState(sampleCameras);
  const [workers, setWorkers] = useState(sampleWorkers);
  const [vehicles, setVehicles] = useState(sampleVehicles);
  const [mode, setMode] = useState("Demo");
  return (
    <FactoryContext.Provider
      value={{ cameras, setCameras, workers, setWorkers, vehicles, setVehicles, mode, setMode }}
    >
      {children}
    </FactoryContext.Provider>
  );
}
export function useFactory() {
  const value = useContext(FactoryContext);
  if (!value) throw new Error("Factory provider is required");
  return value;
}
