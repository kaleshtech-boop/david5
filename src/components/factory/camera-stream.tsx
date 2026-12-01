import { useEffect, useRef, useState } from "react";
import { Camera as CameraIcon, CircleAlert } from "lucide-react";
import { hasDeviceSource, isPlayableStreamUrl, type Camera, type CameraStatus } from "@/lib/factory/data";
import { getCameraSnapshot } from "@/lib/factory/factory.functions";
import { takeJpegFrames } from "@/lib/factory/mjpeg";
import { supabase } from "@/integrations/supabase/client";

type LiveMode = "connecting" | "video" | "snapshots";

/** Reads the relayed MJPEG feed and paints each picture as it arrives. Resolves false if no picture arrives. */
async function playVideoFeed(cameraId: string, abort: AbortSignal, paint: (frame: Blob) => void) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return false;
  const response = await fetch(`/api/camera-live/${cameraId}`, { headers: { Authorization: `Bearer ${token}` }, signal: abort });
  if (!response.ok || !response.body) return false;
  const reader = response.body.getReader();
  const firstFrame = setTimeout(() => void reader.cancel(), 8000);
  let buffer = new Uint8Array(0);
  let painted = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done || abort.aborted) break;
      const joined = new Uint8Array(buffer.length + value.length);
      joined.set(buffer);
      joined.set(value, buffer.length);
      const { frames, rest } = takeJpegFrames(joined);
      buffer = rest.length > 4000000 ? new Uint8Array(0) : rest;
      const latest = frames[frames.length - 1];
      if (latest) {
        if (!painted) clearTimeout(firstFrame);
        painted = true;
        paint(new Blob([latest], { type: "image/jpeg" }));
      }
    }
  } catch {
    // stream closed or aborted
  } finally {
    clearTimeout(firstFrame);
  }
  return painted;
}

/** Live view through the server with the saved camera/NVR login: smooth video when the device offers it, fast pictures otherwise. */
function DeviceLive({ camera, onStatus }: { camera: Camera; onStatus?: (status: CameraStatus) => void }) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [hasPicture, setHasPicture] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<LiveMode>("connecting");
  const onStatusRef = useRef(onStatus);
  useEffect(() => { onStatusRef.current = onStatus; }, [onStatus]);
  useEffect(() => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let shownUrl = "";
    let decoding = false;
    setHasPicture(false);
    setError("");
    setMode("connecting");
    const online = () => onStatusRef.current?.(camera.aiEnabled ? "AI Active" : "Online");
    const show = (src: string, isBlob: boolean) => {
      const img = imgRef.current;
      if (!img) return;
      const previous = shownUrl;
      img.src = src;
      shownUrl = isBlob ? src : "";
      if (previous) URL.revokeObjectURL(previous);
      setHasPicture(true);
      setError("");
    };
    const paintFrame = (frame: Blob) => {
      if (decoding) return; // drop frames the screen cannot keep up with, so video never lags behind
      decoding = true;
      const url = URL.createObjectURL(frame);
      const preload = new Image();
      preload.onload = preload.onerror = () => { decoding = false; if (!abort.signal.aborted) show(url, true); else URL.revokeObjectURL(url); };
      preload.src = url;
    };
    const pollSnapshots = async () => {
      try {
        const result = await getCameraSnapshot({ data: { id: camera.id } });
        if (abort.signal.aborted) return;
        if (result.image) { show(result.image, false); online(); }
        else { setError(result.error); onStatusRef.current?.("Offline"); }
      } catch {
        if (!abort.signal.aborted) { setError("Live picture request failed"); onStatusRef.current?.("Offline"); }
      }
      if (!abort.signal.aborted) timer = setTimeout(() => void pollSnapshots(), document.hidden ? 5000 : 400);
    };
    const run = async () => {
      let videoWorked = false;
      for (let attempt = 0; attempt < 5 && !abort.signal.aborted; attempt++) {
        setMode("connecting");
        const played = await playVideoFeed(camera.id, abort.signal, (frame) => {
          if (!videoWorked) { videoWorked = true; setMode("video"); online(); }
          paintFrame(frame);
        }).catch(() => false);
        if (!played || abort.signal.aborted) break;
        await new Promise((resolve) => { timer = setTimeout(resolve, 1000); });
      }
      if (abort.signal.aborted) return;
      setMode("snapshots");
      void pollSnapshots();
    };
    void run();
    return () => {
      abort.abort();
      if (timer) clearTimeout(timer);
      if (shownUrl) URL.revokeObjectURL(shownUrl);
    };
  }, [camera.id, camera.aiEnabled]);
  return (
    <div className="size-full relative bg-surface">
      <img ref={imgRef} className={`size-full object-cover ${hasPicture ? "" : "invisible"}`} alt={`${camera.name} live view`} />
      {hasPicture && (
        <span className="absolute bottom-1.5 right-1.5 rounded bg-background/70 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
          {mode === "video" ? "Live video" : "Fast pictures"}
        </span>
      )}
      {!hasPicture && !error && <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Connecting to camera…</div>}
      {error && !hasPicture && (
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
  // A camera's own web page (e.g. http://ip/#/live) is not video: ignore it and use the saved camera login instead.
  const streamUrl = isPlayableStreamUrl(camera.streamUrl) ? camera.streamUrl : "";
  useEffect(() => { onStatusRef.current = onStatus; }, [onStatus]);
  useEffect(() => {
    setError("");
    setLoaded(false);
    const video = videoRef.current;
    if (!video || !streamUrl) return;
    let disposed = false;
    let destroy: (() => void) | undefined;
    const markLoaded = () => {
      if (disposed) return;
      setLoaded(true);
      onStatusRef.current?.(camera.aiEnabled ? "AI Active" : "Online");
    };
    const markError = () => {
      if (disposed) return;
      setError(streamUrl.startsWith("/api/camera-bridge/")
        ? "The bridge video could not be loaded. Check go2rtc, the camera login, and camera port 554 from the bridge PC."
        : "The stream could not be loaded. Check HTTPS, CORS, and the NVR bridge.");
      onStatusRef.current?.("Offline");
    };
    video.addEventListener("loadeddata", markLoaded);
    video.addEventListener("error", markError);
    const internalBridge = streamUrl.startsWith("/api/camera-bridge/");
    if (streamUrl.includes(".m3u8") && (internalBridge || !video.canPlayType("application/vnd.apple.mpegurl"))) {
      void import("hls.js").then(async ({ default: Hls }) => {
        if (disposed) return;
        if (!Hls.isSupported()) {
          markError();
          return;
        }
        let authorization = "";
        if (internalBridge) {
          const { data } = await supabase.auth.getSession();
          if (disposed) return;
          authorization = data.session?.access_token ? `Bearer ${data.session.access_token}` : "";
          if (!authorization) { markError(); return; }
        }
        const hls = new Hls({
          lowLatencyMode: true,
          maxBufferLength: 12,
          backBufferLength: 30,
          ...(authorization ? { xhrSetup: (xhr) => xhr.setRequestHeader("Authorization", authorization) } : {}),
        });
        hls.loadSource(streamUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event, details) => {
          if (details.fatal) markError();
        });
        destroy = () => hls.destroy();
      }).catch(markError);
    } else {
      video.src = streamUrl;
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
  }, [streamUrl, camera.aiEnabled, controls]);
  if (!streamUrl && hasDeviceSource(camera)) return <DeviceLive camera={camera} {...(onStatus ? { onStatus } : {})} />;
  if (!streamUrl && !camera.snapshotUrl) {
    return (
      <div className="size-full flex flex-col items-center justify-center gap-2 text-muted-foreground p-5 text-center">
        <CameraIcon size={28} />
        <span className="text-xs">No stream configured</span>
        <span className="text-[10px]">{camera.streamUrl ? "The stream address is a web page, not video. Use an .m3u8 address or the camera IP and login." : "Add an HLS stream or snapshot URL in camera settings."}</span>
      </div>
    );
  }
  return (
    <div className="size-full relative bg-surface">
      {streamUrl ? (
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
