import { deviceBaseUrl, mjpegPath, onvifSecurityHeader, snapshotPath } from "./device.server";
import { takeJpegFrames } from "./mjpeg";
import { hasDeviceSource } from "./data";

test("NVR address accepts bare IP and IP:port", () => {
  expect(deviceBaseUrl("192.168.1.64")).toBe("http://192.168.1.64");
  expect(deviceBaseUrl("1.2.3.4:8080/")).toBe("http://1.2.3.4:8080");
});
test("brand snapshot paths per channel", () => {
  expect(snapshotPath("hikvision", 3)).toBe("/ISAPI/Streaming/channels/301/picture");
  expect(snapshotPath("cpplus", 2)).toBe("/cgi-bin/snapshot.cgi?channel=2");
});
test("camera goes live with NVR channel or IP", () => {
  expect(hasDeviceSource({ nvrId: "x", channel: 1, ipAddress: "" })).toBe(true);
  expect(hasDeviceSource({ nvrId: null, channel: null, ipAddress: "1.2.3.4" })).toBe(true);
  expect(hasDeviceSource({ nvrId: "x", channel: null, ipAddress: "" })).toBe(false);
});
test("brand live video paths use the channel sub stream", () => {
  expect(mjpegPath("hikvision", 3)).toBe("/ISAPI/Streaming/channels/302/httpPreview");
  expect(mjpegPath("cpplus", 2)).toBe("/cgi-bin/mjpg/video.cgi?channel=2&subtype=1");
  expect(mjpegPath("generic", 1)).toBeNull();
});
test("video stream splits into whole pictures and keeps the partial one", () => {
  const header = [45, 45, 98, 13, 10];
  const frame = [0xff, 0xd8, 1, 2, 0xff, 0xd9];
  const result = takeJpegFrames(new Uint8Array([...header, ...frame, ...header, 0xff, 0xd8, 7]));
  expect(result.frames.length).toBe(1);
  expect(Array.from(result.frames[0] ?? [])).toEqual(frame);
  expect(Array.from(result.rest)).toEqual([0xff, 0xd8, 7]);
});
test("ONVIF login uses the standard password digest", async () => {
  // Reference values from the ONVIF/WS-Security specification example.
  const nonce = Uint8Array.from(atob("LKqI6G/AikKCQrN0zqZFlg=="), (c) => c.charCodeAt(0));
  const header = await onvifSecurityHeader("admin", "userpassword", nonce, "2010-09-16T07:50:45Z");
  expect(header).toContain(">tuOSpGlFlIXsozq4HFNeeGeFLEI=</Password>");
});

test("only real video addresses are played as a stream", async () => {
  const { isPlayableStreamUrl } = await import("./data");
  expect(isPlayableStreamUrl("https://nvr.example.com/live/camera1.m3u8")).toBe(true);
  expect(isPlayableStreamUrl("/api/camera-bridge/123e4567-e89b-42d3-a456-426614174000/123e4567-e89b-42d3-a456-426614174001/stream.m3u8")).toBe(true);
  expect(isPlayableStreamUrl("/api/camera-bridge/not-a-camera/stream.m3u8")).toBe(false);
  expect(isPlayableStreamUrl("http://103.104.48.121/live")).toBe(false);
  expect(isPlayableStreamUrl("https://103.104.48.121/#/live")).toBe(false);
  expect(isPlayableStreamUrl("rtsp://103.104.48.121:554/stream1")).toBe(false);
  expect(isPlayableStreamUrl("")).toBe(false);
});

import { pickOnvifProfile } from "./device.server";
describe("pickOnvifProfile", () => {
  it("picks the recorder channel's own profile", () => {
    const tokens = ["protoken_ch0001", "protoken_ch0002", "protoken_ch0010", "protoken_ch0012"];
    expect(pickOnvifProfile(tokens, 2)).toBe("protoken_ch0002");
    expect(pickOnvifProfile(tokens, 1)).toBe("protoken_ch0001");
    expect(pickOnvifProfile(tokens, 12)).toBe("protoken_ch0012");
  });
  it("falls back to profile order for unnumbered tokens", () => {
    expect(pickOnvifProfile(["Profile_1", "Profile_2"], 2)).toBe("Profile_2");
  });
});
test("recorder channel count comes from ONVIF profile tokens", async () => {
  const { countOnvifChannels } = await import("./device.server");
  expect(countOnvifChannels(["protoken_ch0001", "protoken_ch0001_sub", "protoken_ch0002", "protoken_ch0016"])).toBe(3);
  expect(countOnvifChannels(["Profile_1", "Profile_2"])).toBe(2);
});
test("recorder is tried on the saved address, then HTTPS and HTTP", async () => {
  const { recorderCandidates } = await import("./device.server");
  expect(recorderCandidates("http://1.2.3.4")).toEqual(["http://1.2.3.4", "https://1.2.3.4"]);
  expect(recorderCandidates("http://1.2.3.4:8080")).toEqual(["http://1.2.3.4:8080", "https://1.2.3.4", "http://1.2.3.4"]);
});
