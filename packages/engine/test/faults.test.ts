import { describe, it, expect } from "vitest";
import { contentDistributionFault } from "../src/faults/contentDistribution.js";
import { collectionLimitingFault } from "../src/faults/collectionLimiting.js";
import { maintenanceWindowFault } from "../src/faults/maintenanceWIndow.js";
import { findFault, faultLibrary } from "../src/faults/library.js";

describe("fault library", () => {
  it("contains all registered faults", () => {
    expect(faultLibrary.length).toBeGreaterThanOrEqual(3);
  });

  it("finds a fault by id", () => {
    const fault = findFault("content-not-distributed");
    expect(fault).toBeDefined();
    expect(fault?.name).toBe("Content not distributed to any DP");
  });

  it("returns undefined for unknown fault id", () => {
    expect(findFault("does-not-exist")).toBeUndefined();
  });
});

describe("contentDistributionFault.verify", () => {
  it("returns false when no content is distributed", () => {
    expect(contentDistributionFault.verify({ distributedCount: 0 })).toBe(false);
  });

  it("returns true when at least one DP has the content", () => {
    expect(contentDistributionFault.verify({ distributedCount: 1 })).toBe(true);
  });
});

describe("collectionLimitingFault.verify", () => {
  it("returns false when device is not in the collection", () => {
    expect(collectionLimitingFault.verify({ deviceInCollection: false })).toBe(false);
  });

  it("returns true when device is in the collection", () => {
    expect(collectionLimitingFault.verify({ deviceInCollection: true })).toBe(true);
  });
});

describe("maintenanceWindowFault.verify", () => {
  it("returns false when no window and not installed", () => {
    expect(maintenanceWindowFault.verify({ hasMaintenanceWindow: false, updatesInstalled: false })).toBe(false);
  });

  it("returns true when a window exists", () => {
    expect(maintenanceWindowFault.verify({ hasMaintenanceWindow: true, updatesInstalled: false })).toBe(true);
  });

  it("returns true when updates are installed (even without window)", () => {
    expect(maintenanceWindowFault.verify({ hasMaintenanceWindow: false, updatesInstalled: true })).toBe(true);
  });
});