import { describe, it, expect } from "vitest";
import { evaluateAdSystemDiscovery } from "../src/discovery.js";

describe("evaluateAdSystemDiscovery", () => {
  it("does not rediscover already discovered devices", () => {
    const device = { deviceName: "PC1", resourceId: 16777220 };
    const result = evaluateAdSystemDiscovery(device, 16777250);
    expect(result.discovered).toBe(false);
    expect(result.newResourceId).toBeNull();
  });

  it("discovers undiscovered devices and assigns a new resourceId", () => {
    const device = { deviceName: "PC1", resourceId: null };
    const result = evaluateAdSystemDiscovery(device, 16777250);
    expect(result.discovered).toBe(true);
    expect(result.newResourceId).toBe(16777250);
  });
});