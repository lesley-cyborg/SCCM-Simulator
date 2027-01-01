import { describe, it, expect } from "vitest";
import { firewallDisabledFault } from "../src/faults/firewallDisabled.js";
import { tsStepFailsFault } from "../src/faults/tsStepFails.js";
import { agentOfflineFault } from "../src/faults/agentoffline.js";
import { faultLibrary } from "../src/faults/library.js";

describe("extended fault library", () => {
  it("contains all 6 registered faults", () => {
    expect(faultLibrary.length).toBe(6);
  });
});

describe("firewallDisabledFault.verify", () => {
  it("returns false when firewall is disabled", () => {
    expect(firewallDisabledFault.verify({ firewallEnabled: false })).toBe(false);
  });
  it("returns true when firewall is enabled", () => {
    expect(firewallDisabledFault.verify({ firewallEnabled: true })).toBe(true);
  });
});

describe("tsStepFailsFault.verify", () => {
  it("returns false when TS run has not succeeded", () => {
    expect(tsStepFailsFault.verify({ tsRunSucceeded: false })).toBe(false);
  });
  it("returns true when TS run succeeded", () => {
    expect(tsStepFailsFault.verify({ tsRunSucceeded: true })).toBe(true);
  });
});

describe("agentOfflineFault.verify", () => {
  it("returns false when agent is offline", () => {
    expect(agentOfflineFault.verify({ agentOffline: true, clientStateActive: false })).toBe(false);
  });
  it("returns true when agent is online and active", () => {
    expect(agentOfflineFault.verify({ agentOffline: false, clientStateActive: true })).toBe(true);
  });
});