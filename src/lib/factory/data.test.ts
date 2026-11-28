import { describe, expect, it } from "vitest";
import { workedHours, filterRecords, csvContent, localDate } from "./data";

describe("FactoryGuard real-data utilities", () => {
  it("calculates active hours from check-in to last seen", () => {
    expect(workedHours("07:52", "14:32")).toBe("6h 40m");
  });
  it("calculates overnight shifts across midnight", () => {
    expect(workedHours("20:00", "08:15")).toBe("12h 15m");
  });
  it("leaves absent attendance hours empty", () => {
    expect(workedHours("", "")).toBe("—");
  });
  it("searches saved camera names without case sensitivity", () => {
    const fixtures = [{ id: "camera-1", name: "Main Gate" }, { id: "camera-2", name: "Kiln Area" }];
    expect(filterRecords(fixtures, "KILN", ["name"]).map((camera) => camera.id)).toEqual(["camera-2"]);
  });
  it("escapes quotes and commas in exported reports", () => {
    expect(csvContent(["Vendor"], [['Raja, "Logistics"']])).toBe('"Vendor"\r\n"Raja, ""Logistics"""');
  });
  it("formats stored event dates in the facility timezone", () => {
    expect(localDate("2026-11-28T00:30:00.000Z")).toBe("2026-11-28");
  });
});
