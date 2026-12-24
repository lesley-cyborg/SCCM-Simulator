import { describe, it, expect } from "vitest";
import { evaluateDirectRules } from "../src/collections.js";

describe("evaluateDirectRules", () => {
  it("adds direct device members to an empty collection", () => {
    const result = evaluateDirectRules([], [1, 2, 3], []);
    expect(result).toHaveLength(3);
    expect(result[0].deviceId).toBe(1);
  });

  it("deduplicates devices already in the collection", () => {
    const existing = [{ deviceId: 1 }];
    const result = evaluateDirectRules(existing, [1, 2], []);
    expect(result).toHaveLength(2);
  });

  it("adds direct user members", () => {
    const result = evaluateDirectRules([], [], [10, 20]);
    expect(result).toHaveLength(2);
    expect(result[0].userId).toBe(10);
  });

  it("returns existing members unchanged when no rules match", () => {
    const existing = [{ deviceId: 1 }, { userId: 5 }];
    const result = evaluateDirectRules(existing, [], []);
    expect(result).toHaveLength(2);
  });
});
