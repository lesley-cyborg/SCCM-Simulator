import { describe, it, expect } from "vitest";
import { evaluateConfigRule } from "../src/compliance/compliance.js";

describe("evaluateConfigRule", () => {
  const facts = { firewallEnabled: false, bitlockerEnabled: true, localAdminsCount: 3 };

  it("evaluates equals operator correctly", () => {
    const rule = { id: "1", configItemId: "ci-1", factField: "firewallEnabled", operator: "equals", expectedValue: true };
    const result = evaluateConfigRule(rule, facts);
    expect(result.isCompliant).toBe(false);
    expect(result.actualValue).toBe(false);
  });

  it("evaluates lessThan operator correctly", () => {
    const rule = { id: "2", configItemId: "ci-2", factField: "localAdminsCount", operator: "lessThan", expectedValue: 5 };
    const result = evaluateConfigRule(rule, facts);
    expect(result.isCompliant).toBe(true);
  });

  it("evaluates greaterThan operator correctly", () => {
    const rule = { id: "3", configItemId: "ci-3", factField: "localAdminsCount", operator: "greaterThan", expectedValue: 5 };
    const result = evaluateConfigRule(rule, facts);
    expect(result.isCompliant).toBe(false);
  });
});