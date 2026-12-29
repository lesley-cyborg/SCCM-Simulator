import { describe, it, expect } from "vitest";
import { evaluateRequirements, isAppInstalled } from "../src/applications.js";

describe("evaluateRequirements", () => {
  it("returns true if requirements are null", () => {
    expect(evaluateRequirements("Windows 11", null)).toBe(true);
  });
  it("returns true if device OS is in the list", () => {
    expect(evaluateRequirements("Windows 11 24H2", { os: ["Windows 10 22H2", "Windows 11 24H2"] })).toBe(true);
  });
  it("returns false if device OS is not in the list", () => {
    expect(evaluateRequirements("Windows 10 22H2", { os: ["Windows 11 24H2"] })).toBe(false);
  });
});

describe("isAppInstalled", () => {
  it("returns true if deployment type is installed", () => {
    expect(isAppInstalled([{ deploymentTypeId: "dt-1" }], "dt-1")).toBe(true);
  });
  it("returns false if not installed", () => {
    expect(isAppInstalled([{ deploymentTypeId: "dt-1" }], "dt-2")).toBe(false);
  });
});