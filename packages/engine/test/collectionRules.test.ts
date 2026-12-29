import { describe, it, expect } from "vitest";
import { validateLimitingChain, validateRuleReferences } from "../src/collectionRules.js";
import type { CollectionInput } from "../src/membership.js";

const all: CollectionInput = { id: "all", name: "All Systems", type: "DEVICE", limitingCollectionId: null, rules: [] };
const a: CollectionInput = { id: "a", name: "A", type: "DEVICE", limitingCollectionId: "all", rules: [] };
const b: CollectionInput = { id: "b", name: "B", type: "DEVICE", limitingCollectionId: "a", rules: [] };

describe("validateLimitingChain", () => {
  it("accepts a valid chain", () => expect(() => validateLimitingChain("a", [all, a, b])).not.toThrow());
  it("accepts no limiting collection", () => expect(() => validateLimitingChain(null, [all])).not.toThrow());
  it("rejects an unknown limiting collection", () =>
    expect(() => validateLimitingChain("ghost", [all, a])).toThrow(/Unknown limiting/));
  it("rejects a cyclic limiting chain", () => {
    const x: CollectionInput = { ...a, id: "x", limitingCollectionId: "y" };
    const y: CollectionInput = { ...b, id: "y", limitingCollectionId: "x" };
    expect(() => validateLimitingChain("x", [all, x, y])).toThrow(/Circular limiting/);
  });
});

describe("validateRuleReferences", () => {
  const inc = (ref: string) => ({ ruleType: "INCLUDE" as const, ruleValue: { collectionId: ref } });

  it("accepts references to existing collections", () =>
    expect(() => validateRuleReferences("new", [inc("a")], [all, a, b])).not.toThrow());
  it("rejects an unknown reference", () =>
    expect(() => validateRuleReferences("new", [inc("ghost")], [all, a])).toThrow(/Unknown collection/));
  it("rejects a self reference", () =>
    expect(() => validateRuleReferences("a", [inc("a")], [all, a])).toThrow(/Circular collection reference/));
  it("rejects an include cycle through the proposed rules", () => {
    const bWithRef: CollectionInput = { ...b, rules: [inc("a")] };
    expect(() => validateRuleReferences("a", [inc("b")], [all, a, bWithRef])).toThrow(/Circular collection reference/);
  });
});