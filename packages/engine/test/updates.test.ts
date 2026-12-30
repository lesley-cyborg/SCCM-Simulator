import { describe, it, expect } from "vitest";
import { evaluateADR, isWithinMaintenanceWindow } from "../src/updates.js";

const now = new Date("2026-12-30T12:00:00Z");

describe("evaluateADR", () => {
  const catalogue = [
    { id: "u1", classification: "SecurityUpdates", severity: "Critical", releaseDate: new Date("2026-12-20T00:00:00Z"), isSuperseded: false },
    { id: "u2", classification: "FeaturePacks", severity: "Important", releaseDate: new Date("2026-12-25T00:00:00Z"), isSuperseded: false },
    { id: "u3", classification: "SecurityUpdates", severity: "Critical", releaseDate: new Date("2026-10-01T00:00:00Z"), isSuperseded: false }, // Too old
    { id: "u4", classification: "SecurityUpdates", severity: "Critical", releaseDate: new Date("2026-12-28T00:00:00Z"), isSuperseded: true }, // Superseded
  ];

  it("matches updates by classification and severity", () => {
    const rule = { classifications: ["SecurityUpdates"], severities: ["Critical"], maxAgeDays: 30 };
    const result = evaluateADR(rule, catalogue, now);
    expect(result).toEqual(["u1"]);
  });

  it("returns empty array if no updates match", () => {
    const rule = { classifications: ["Drivers"], severities: ["Low"], maxAgeDays: 30 };
    expect(evaluateADR(rule, catalogue, now)).toEqual([]);
  });

  it("excludes superseded updates", () => {
    const rule = { classifications: ["SecurityUpdates"], severities: ["Critical"], maxAgeDays: 30 };
    const result = evaluateADR(rule, catalogue.filter(u => u.id === "u4"), now);
    expect(result).toEqual([]);
  });
});

describe("isWithinMaintenanceWindow", () => {
  it("returns true if time is within a daily window", () => {
    const windows = [{ dayOfWeek: null, startHour: 10, durationMins: 120 }]; // 10:00 - 12:00
    const checkTime = new Date("2026-12-30T11:30:00Z"); // 11:30 UTC is clearly inside
    expect(isWithinMaintenanceWindow(windows, checkTime)).toBe(true);
  });

  it("returns false if time is outside a daily window", () => {
    const windows = [{ dayOfWeek: null, startHour: 14, durationMins: 60 }]; // 14:00 - 15:00
    const checkTime = new Date("2026-12-30T12:00:00Z"); // 12:00 UTC is clearly outside
    expect(isWithinMaintenanceWindow(windows, checkTime)).toBe(false);
  });

  it("respects dayOfWeek constraints", () => {
    // 2026-12-30 is a Wednesday (3)
    const windows = [{ dayOfWeek: 1, startHour: 10, durationMins: 120 }]; // Monday only
    const checkTime = new Date("2026-12-30T11:30:00Z");
    expect(isWithinMaintenanceWindow(windows, checkTime)).toBe(false);
  });
});