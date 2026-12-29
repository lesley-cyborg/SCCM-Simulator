import { describe, it, expect } from "vitest";
import { evaluateQuery, inSubnet } from "../src/query.js";
import type { DeviceFacts } from "../src/query.js";

const device: DeviceFacts = {
  name: "NT-WS-001", os: "Windows 11 24H2", ipAddress: "10.10.1.11",
  clientState: "ACTIVE", department: "IT",
};

describe("inSubnet", () => {
  it("matches an ip inside the cidr", () => expect(inSubnet("10.10.1.11", "10.10.1.0/24")).toBe(true));
  it("rejects an ip outside the cidr", () => expect(inSubnet("10.10.2.11", "10.10.1.0/24")).toBe(false));
  it("throws on a malformed cidr", () => expect(() => inSubnet("10.0.0.1", "10.0.0.0/99")).toThrow());
});

describe("evaluateQuery", () => {
  it("AND requires every condition", () => {
    const rule = { join: "AND" as const, conditions: [
      { field: "os" as const, operator: "contains" as const, value: "Windows 11" },
      { field: "clientState" as const, operator: "equals" as const, value: "ACTIVE" },
    ]};
    expect(evaluateQuery(rule, device)).toBe(true);
  });
  it("OR requires any condition", () => {
    const rule = { join: "OR" as const, conditions: [
      { field: "os" as const, operator: "contains" as const, value: "Windows 10" },
      { field: "department" as const, operator: "equals" as const, value: "IT" },
    ]};
    expect(evaluateQuery(rule, device)).toBe(true);
  });
  it("nested groups evaluate recursively", () => {
    const rule = { join: "AND" as const, conditions: [
      { field: "clientState" as const, operator: "notEquals" as const, value: "NO_CLIENT" },
      { join: "OR" as const, conditions: [
        { field: "ipAddress" as const, operator: "inSubnet" as const, value: "10.10.1.0/24" },
        { field: "name" as const, operator: "startsWith" as const, value: "SRV-" },
      ]},
    ]};
    expect(evaluateQuery(rule, device)).toBe(true);
  });
  it("empty AND group matches, empty OR group does not", () => {
    expect(evaluateQuery({ join: "AND", conditions: [] }, device)).toBe(true);
    expect(evaluateQuery({ join: "OR", conditions: [] }, device)).toBe(false);
  });
  it("null field fails equals but passes notEquals", () => {
    const noIp = { ...device, ipAddress: null };
    expect(evaluateQuery({ join: "AND", conditions: [{ field: "ipAddress", operator: "equals", value: "x" }] }, noIp)).toBe(false);
    expect(evaluateQuery({ join: "AND", conditions: [{ field: "ipAddress", operator: "notEquals", value: "x" }] }, noIp)).toBe(true);
  });
});