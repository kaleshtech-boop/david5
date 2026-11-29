import { deviceBaseUrl, snapshotPath } from "./device.server";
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
