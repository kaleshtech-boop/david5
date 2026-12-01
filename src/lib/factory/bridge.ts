export const bridgeApiPrefix = "/api/camera-bridge";

export function bridgeStreamName(cameraId: string) {
  return `factoryguard-${cameraId}`;
}

/** Same-origin addresses keep both device passwords on the server. */
export function bridgeCameraUrls(cameraId: string, bridgeId: string) {
  const base = `${bridgeApiPrefix}/${cameraId}/${bridgeId}`;
  return { streamUrl: `${base}/stream.m3u8`, snapshotUrl: `${base}/frame.jpeg` };
}

export function parseBridgeCameraUrl(value: string) {
  const match = /^\/api\/camera-bridge\/([0-9a-f-]{36})\/([0-9a-f-]{36})\/(stream\.m3u8|frame\.jpeg)$/i.exec(value);
  if (!match) return null;
  return { cameraId: match[1]!, bridgeId: match[2]!, file: match[3]!.toLowerCase() as "stream.m3u8" | "frame.jpeg" };
}

/** Uses the address that reached the camera, while retaining its reported RTSP port and path. */
export function rtspSourceUrl(reported: string, cameraBaseUrl: string, username: string | null, password: string | null) {
  const source = new URL(reported);
  if (source.protocol !== "rtsp:" && source.protocol !== "rtsps:") throw new Error("Camera did not provide an RTSP video address");
  const reachable = new URL(cameraBaseUrl);
  source.hostname = reachable.hostname;
  if (!source.port) source.port = source.protocol === "rtsps:" ? "322" : "554";
  if (username) {
    source.username = username;
    source.password = password ?? "";
  }
  return source.toString();
}

export function nvrRtspSource(kind: string, baseUrl: string, channel: number, username: string | null, password: string | null) {
  const base = new URL(baseUrl);
  const path = kind === "hikvision" || kind === "hifocus"
    ? `/ISAPI/Streaming/channels/${channel}01`
    : kind === "cpplus" ? `/cam/realmonitor?channel=${channel}&subtype=0` : null;
  if (!path) throw new Error("This recorder needs its own go2rtc stream configuration");
  return rtspSourceUrl(`rtsp://${base.hostname}${path}`, baseUrl, username, password);
}

/** Rewrites go2rtc playlist references to the authenticated same-origin relay. */
export function relayHlsPlaylist(playlist: string, cameraId: string, bridgeId: string) {
  const rewrite = (reference: string) => {
    try {
      const parsed = new URL(reference, "http://bridge.local/api/hls/");
      const file = parsed.pathname.split("/").pop() ?? "";
      if (!["playlist.m3u8", "segment.ts", "init.mp4", "segment.m4s"].includes(file)) return reference;
      return `${bridgeApiPrefix}/${cameraId}/${bridgeId}/${file}${parsed.search}`;
    } catch {
      return reference;
    }
  };
  return playlist.split(/\r?\n/).map((line) => {
    if (line.startsWith("#EXT-X-MAP:")) return line.replace(/URI="([^"]+)"/, (_all, uri: string) => `URI="${rewrite(uri)}"`);
    if (!line.trim() || line.startsWith("#")) return line;
    return rewrite(line.trim());
  }).join("\n");
}
