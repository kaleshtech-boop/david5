import { useEffect, useRef, useState } from "react";
import { Camera as CameraIcon, CircleAlert } from "lucide-react";
import { hasDeviceSource, type Camera, type CameraStatus } from "@/lib/factory/data";
import { getCameraSnapshot } from "@/lib/factory/factory.functions";

/** Live picture pulled through the server with the saved camera/NVR login, refreshed continuously. */
function DeviceLive({ camera, onStatus }: { camera: Camera; onStatus?: (status: CameraStatus) => void }) {
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const onStatusRef = useRef(onStatus);
  useEffect(() => { onStatusRef.current = onStatus; }, [onStatus]);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const result = await getCameraSnapshot({ data: { id: camera.id } });
        if (stopped) return;
        if (result.image) {
          setImage(result.image);
          setError("");
          onStatusRef.current?.(camera.aiEnabled ? "AI Active" : "Online");
        } else {
          setError(result.error);
          onStatusRef.current?.("Offline");
        }
      } catch {
        if (!stopped) { setError("Live picture request failed"); onStatusRef.current?.("Offline"); }
      }
      if (!stopped) timer = setTimeout(tick, document.hidden ? 5000 : 1000);
    };
    void tick();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [camera.id, camera.aiEnabled]);
  return (
    <div className="size-full relative bg-surface">
      {image && <img className="size-full object-cover" src={image} alt={`${camera.name} live view`} />}
      {!image && !error && <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Connecting to camera…</div>}
      {error && !image && (
        <div className="absolute inset-0 bg-surface/95 flex flex-col items-center justify-center gap-2 p-5 text-center">
          <CircleAlert className="text-warning" size={24} />
          <p className="text-[11px] text-muted-foreground">{error}</p>
        </div>
      )}
    </div>
  );
}

export function CameraStream({
  camera,
  controls = false,
  onStatus,
}: {
  camera: Camera;
  controls?: boolean;
  onStatus?: (status: CameraStatus) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onStatusRef = useRef(onStatus);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { onStatusRef.current = onStatus; }, [onStatus]);
  useEffect(() => {
    setError("");
    setLoaded(false);
    const video = videoRef.current;
    if (!video || !camera.streamUrl) return;
    let disposed = false;
    let destroy: (() => void) | undefined;
    const markLoaded = () => {
      if (disposed) return;
      setLoaded(true);
      onStatusRef.current?.(camera.aiEnabled ? "AI Active" : "Online");
    };
    const markError = () => {
      if (disposed) return;
      setError("The stream could not be loaded. Check HTTPS, CORS, and the NVR bridge.");
      onStatusRef.current?.("Offline");
    };
    video.addEventListener("loadeddata", markLoaded);
    video.addEventListener("error", markError);
    if (camera.streamUrl.includes(".m3u8") && !video.canPlayType("application/vnd.apple.mpegurl")) {
      void import("hls.js").then(({ default: Hls }) => {
        if (disposed) return;
        if (!Hls.isSupported()) {
          markError();
          return;
        }
        const hls = new Hls({ lowLatencyMode: true, maxBufferLength: 12, backBufferLength: 30 });
        hls.loadSource(camera.streamUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event, details) => {
          if (details.fatal) markError();
        });
        destroy = () => hls.destroy();
      }).catch(markError);
    } else {
      video.src = camera.streamUrl;
      video.load();
    }
    if (!controls) void video.play().catch(() => undefined);
    return () => {
      disposed = true;
      video.removeEventListener("loadeddata", markLoaded);
      video.removeEventListener("error", markError);
      video.pause();
      destroy?.();
    };
  }, [camera.streamUrl, camera.aiEnabled, controls]);
  if (!camera.streamUrl && hasDeviceSource(camera)) return <DeviceLive camera={camera} {...(onStatus ? { onStatus } : {})} />;
  if (!camera.streamUrl && !camera.snapshotUrl) {
    return (
      <div className="size-full flex flex-col items-center justify-center gap-2 text-muted-foreground p-5 text-center">
        <CameraIcon size={28} />
        <span className="text-xs">No stream configured</span>
        <span className="text-[10px]">Add an HLS stream or snapshot URL in camera settings.</span>
      </div>
    );
  }
  return (
    <div className="size-full relative bg-surface">
      {camera.streamUrl ? (
        <video ref={videoRef} className="size-full object-cover" muted playsInline autoPlay={!controls} controls={controls} />
      ) : (
        <img
          className="size-full object-cover"
          src={camera.snapshotUrl}
          alt={`${camera.name} current camera snapshot`}
          onLoad={() => { setLoaded(true); onStatusRef.current?.(camera.aiEnabled ? "AI Active" : "Online"); }}
          onError={() => { setError("Snapshot could not be loaded"); onStatusRef.current?.("Offline"); }}
        />
      )}
      {!loaded && !error && <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Connecting to camera…</div>}
      {error && (
        <div className="absolute inset-0 bg-surface/95 flex flex-col items-center justify-center gap-2 p-5 text-center">
          <CircleAlert className="text-warning" size={24} />
          <p className="text-[11px] text-muted-foreground">{error}</p>
        </div>
      )}
    </div>
  );
}
