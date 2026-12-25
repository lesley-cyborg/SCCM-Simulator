import { describe, it, expect } from "vitest";
import { evaluateClientPush, ClientPushResult } from "../src/clientPush.js";
import type { ResolvedLocation } from "../src/boundaries.js";

describe("evaluateClientPush", () => {
  const validLocation: ResolvedLocation = {
    boundaryId: 1,
    boundaryGroupId: 10,
    boundaryGroupName: "Novatide HQ",
    siteSystems: [{ id: 100, serverName: "mp.novatide.local", role: "MP" }],
  };

  it("fails if device is undiscovered (no resourceId)", () => {
    const result = evaluateClientPush({ name: "PC1", resourceId: null, clientState: "NO_CLIENT" }, validLocation);
    expect(result.result).toBe(ClientPushResult.UNDISCOVERED);
  });

  it("fails if device already has a client", () => {
    const result = evaluateClientPush({ name: "PC1", resourceId: 16777220, clientState: "ACTIVE" }, validLocation);
    expect(result.result).toBe(ClientPushResult.ALREADY_INSTALLED);
  });

  it("fails if device is outside all boundaries", () => {
    const result = evaluateClientPush({ name: "PC1", resourceId: 16777220, clientState: "NO_CLIENT" }, null);
    expect(result.result).toBe(ClientPushResult.NO_BOUNDARY_GROUP);
  });

  it("fails if boundary group has no Management Point", () => {
    const noMPLocation: ResolvedLocation = {
      ...validLocation,
      siteSystems: [{ id: 101, serverName: "dp.novatide.local", role: "DP" }],
    };
    const result = evaluateClientPush({ name: "PC1", resourceId: 16777220, clientState: "NO_CLIENT" }, noMPLocation);
    expect(result.result).toBe(ClientPushResult.NO_MANAGEMENT_POINT);
  });

  it("succeeds for a valid unmanaged device in a valid boundary group", () => {
    const result = evaluateClientPush({ name: "PC1", resourceId: 16777220, clientState: "NO_CLIENT" }, validLocation);
    expect(result.result).toBe(ClientPushResult.SUCCESS);
  });
});