import { describe, expect, it } from "vitest";
import { cameras, workedHours, filterRecords, csvContent, materialEvents } from "./data";

describe("Factory sample operations", () => {
  it("includes the six factory zones from the brief", () => {
    expect(cameras.map((c) => c.name)).toEqual([
      "Main Gate",
      "Kiln Area",
      "Molding Yard",
      "Loading Bay",
      "Raw Material Zone",
      "Dispatch Area",
    ]);
  });
  it("calculates active hours from check-in to last seen", () => {
    expect(workedHours("07:52", "14:32")).toBe("6h 40m");
  });
  it("calculates overnight shifts across midnight", () => {
    expect(workedHours("20:00", "08:15")).toBe("12h 15m");
  });
  it("leaves absent attendance hours empty", () => {
    expect(workedHours("", "")).toBe("—");
  });
  it("searches by camera name without case sensitivity", () => {
    expect(filterRecords(cameras, "KILN", ["name"]).map((c) => c.id)).toEqual(["CAM-02"]);
  });
  it("escapes quotes and commas in exported reports", () => {
    expect(csvContent(["Vendor"], [['Raja, "Logistics"']])).toBe(
      '"Vendor"\r\n"Raja, ""Logistics"""',
    );
  });
  it("separates day and night material counts", () => {
    expect(
      materialEvents
        .filter((e) => e.date === "2026-11-27" && e.shift === "Night")
        .reduce((sum, e) => sum + e.quantity, 0),
    ).toBe(4200);
  });
});
