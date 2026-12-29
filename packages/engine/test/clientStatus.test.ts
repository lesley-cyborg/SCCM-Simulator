import { describe, it, expect } from "vitest";
import { computeClientStatus, evaluateHeartbeatDiscovery } from "../src/clientStatus.js";

describe("computeClientStatus", () => {
  it("returns NO_CLIENT for uninstalled devices", () => {
    const device = { clientState: "NO_CLIENT", lastHeartbeatAt: null };
    expect(computeClientStatus(device, new Date("2026-01-15T00:00:00Z"))).toBe("NO_CLIENT");
  });

  it("returns ACTIVE if heartbeat is within 7 days", () => {
    const device = { clientState: "ACTIVE", lastHeartbeatAt: new Date("2026-01-14T00:00:00Z") };
    expect(computeClientStatus(device, new Date("2026-01-15T00:00:00Z"))).toBe("ACTIVE");
  });

  it("returns INACTIVE if heartbeat is older than 7 days", () => {
    const device = { clientState: "ACTIVE", lastHeartbeatAt: new Date("2026-01-01T00:00:00Z") };
    expect(computeClientStatus(device, new Date("2026-01-15T00:00:00Z"))).toBe("INACTIVE");
  });

  it("returns INACTIVE if client is ACTIVE but never heartbeated", () => {
    const device = { clientState: "ACTIVE", lastHeartbeatAt: null };
    expect(computeClientStatus(device, new Date("2026-01-15T00:00:00Z"))).toBe("INACTIVE");
  });
});

describe("evaluateHeartbeatDiscovery", () => {
  it("does not mark NO_CLIENT devices inactive", () => {
    const device = { clientState: "NO_CLIENT", lastHeartbeatAt: null };
    const result = evaluateHeartbeatDiscovery(device, new Date("2026-01-15T00:00:00Z"));
    expect(result.shouldMarkInactive).toBe(false);
  });

  it("marks ACTIVE devices with stale heartbeats as inactive", () => {
    const device = { clientState: "ACTIVE", lastHeartbeatAt: new Date("2026-01-01T00:00:00Z") };
    const result = evaluateHeartbeatDiscovery(device, new Date("2026-01-15T00:00:00Z"));
    expect(result.shouldMarkInactive).toBe(true);
  });

  it("does not mark ACTIVE devices with recent heartbeats as inactive", () => {
    const device = { clientState: "ACTIVE", lastHeartbeatAt: new Date("2026-01-14T00:00:00Z") };
    const result = evaluateHeartbeatDiscovery(device, new Date("2026-01-15T00:00:00Z"));
    expect(result.shouldMarkInactive).toBe(false);
  });
});