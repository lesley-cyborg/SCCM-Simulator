import { describe, it, expect } from "vitest";
import { buildClientInstallPlan, totalInstallDelayMs } from "../src/clientInstall.js";

describe("buildClientInstallPlan", () => {
  it("starts and ends in ccmsetup.log", () => {
    const plan = buildClientInstallPlan("mp.novatide.local");
    expect(plan[0].file).toBe("ccmsetup.log");
    expect(plan[plan.length - 1].message).toContain("exit code 0");
  });

  it("resolves location through ClientLocation.log", () => {
    const plan = buildClientInstallPlan("mp.novatide.local");
    expect(plan.some((s) => s.file === "ClientLocation.log")).toBe(true);
  });

  it("takes simulated time, never zero", () => {
    expect(totalInstallDelayMs(buildClientInstallPlan("mp.novatide.local"))).toBeGreaterThan(0);
  });

  it("rejects an empty management point", () => {
    expect(() => buildClientInstallPlan("")).toThrow();
  });
});