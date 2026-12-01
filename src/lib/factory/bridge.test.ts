import { bridgeCameraUrls, bridgeStreamName, nvrRtspSource, parseBridgeCameraUrl, relayHlsPlaylist, rtspSourceUrl } from "./bridge";

const cameraId = "123e4567-e89b-42d3-a456-426614174000";
const bridgeId = "123e4567-e89b-42d3-a456-426614174001";

test("go2rtc uses one safe stream name and private camera URLs", () => {
  expect(bridgeStreamName(cameraId)).toBe(`factoryguard-${cameraId}`);
  const urls = bridgeCameraUrls(cameraId, bridgeId);
  expect(urls.streamUrl).toBe(`/api/camera-bridge/${cameraId}/${bridgeId}/stream.m3u8`);
  expect(parseBridgeCameraUrl(urls.snapshotUrl)).toEqual({ cameraId, bridgeId, file: "frame.jpeg" });
  expect(parseBridgeCameraUrl("https://camera.example.com/snapshot.jpg")).toBeNull();
});

test("ONVIF RTSP keeps the video port and uses the reachable camera host", () => {
  const source = new URL(rtspSourceUrl("rtsp://192.168.1.20/live/main", "http://203.0.113.10:8080", "operator", "test-password"));
  expect(source.hostname).toBe("203.0.113.10");
  expect(source.port).toBe("554");
  expect(source.pathname).toBe("/live/main");
  expect(source.username).toBe("operator");
});

test("NVR channels map to their real RTSP addresses", () => {
  expect(nvrRtspSource("hikvision", "http://203.0.113.10", 3, null, null)).toBe("rtsp://203.0.113.10:554/ISAPI/Streaming/channels/301");
  expect(nvrRtspSource("cpplus", "http://203.0.113.10", 2, null, null)).toBe("rtsp://203.0.113.10:554/cam/realmonitor?channel=2&subtype=0");
  expect(() => nvrRtspSource("generic", "http://203.0.113.10", 1, null, null)).toThrow("own go2rtc");
});

test("HLS playlists and initialization maps stay on the authenticated relay", () => {
  const playlist = [
    "#EXTM3U",
    `#EXT-X-MAP:URI="/api/hls/init.mp4?id=abc_123"`,
    "/api/hls/segment.m4s?id=abc_123",
    "segment.ts?id=next-segment",
  ].join("\n");
  const relayed = relayHlsPlaylist(playlist, cameraId, bridgeId);
  expect(relayed).toContain(`URI="/api/camera-bridge/${cameraId}/${bridgeId}/init.mp4?id=abc_123"`);
  expect(relayed).toContain(`/api/camera-bridge/${cameraId}/${bridgeId}/segment.m4s?id=abc_123`);
  expect(relayed).toContain(`/api/camera-bridge/${cameraId}/${bridgeId}/segment.ts?id=next-segment`);
});
