import { describe, it, expect } from "vitest";
import { resolveCollectionMembers, type CollectionInput, type MembershipContext } from "../src/membership.js";

const devices = [
  { id: "d1", resourceId: 1, name: "PC-1", os: "Windows 11 24H2", ipAddress: "10.10.1.1", clientState: "ACTIVE", department: "IT" },
  { id: "d2", resourceId: 2, name: "PC-2", os: "Windows 10 22H2", ipAddress: "10.10.1.2", clientState: "NO_CLIENT", department: "HR" },
  { id: "d3", resourceId: 3, name: "PC-3", os: "Windows 10 22H2", ipAddress: "10.10.2.3", clientState: "ACTIVE", department: "HR" },
];

const all: CollectionInput = { id: "all", name: "All Systems", type: "DEVICE", limitingCollectionId: null, rules: [] };
const subset: CollectionInput = { id: "sub", name: "Subset", type: "DEVICE", limitingCollectionId: "all", rules: [] };

function ctxWith(collections: CollectionInput[], existing: Record<string, string[]>): MembershipContext {
  return { collections: [all, subset, ...collections], devices, existingMembers: { all: ["d1", "d2", "d3"], sub: ["d1", "d2"], ...existing } };
}

const win10Query = { ruleType: "QUERY" as const, ruleValue: { join: "AND", conditions: [{ field: "os", operator: "contains", value: "Windows 10" }] } };

describe("resolveCollectionMembers", () => {
  it("keeps existing membership for rule-less collections", () => {
    expect([...resolveCollectionMembers("all", ctxWith([], {}))]).toEqual(["d1", "d2", "d3"]);
  });

  it("constrains query results to the limiting collection", () => {
    const target: CollectionInput = { id: "t", name: "Win10 in subset", type: "DEVICE", limitingCollectionId: "sub", rules: [win10Query] };
    expect([...resolveCollectionMembers("t", ctxWith([target], {}))]).toEqual(["d2"]);
  });

  it("adds direct members by resourceId", () => {
    const target: CollectionInput = { id: "t", name: "Direct", type: "DEVICE", limitingCollectionId: "all", rules: [{ ruleType: "DIRECT", ruleValue: { resourceId: 3 } }] };
    expect([...resolveCollectionMembers("t", ctxWith([target], {}))]).toEqual(["d3"]);
  });

  it("unions include collections and subtracts exclude collections", () => {
    const inc: CollectionInput = { id: "inc", name: "Include", type: "DEVICE", limitingCollectionId: "all", rules: [win10Query] };
    const exc: CollectionInput = { id: "exc", name: "Exclude", type: "DEVICE", limitingCollectionId: "all", rules: [{ ruleType: "DIRECT", ruleValue: { resourceId: 2 } }] };
    const target: CollectionInput = {
      id: "t", name: "Combined", type: "DEVICE", limitingCollectionId: "all",
      rules: [{ ruleType: "INCLUDE", ruleValue: { collectionId: "inc" } }, { ruleType: "EXCLUDE", ruleValue: { collectionId: "exc" } }],
    };
    expect([...resolveCollectionMembers("t", ctxWith([inc, exc, target], {}))]).toEqual(["d3"]);
  });

  it("rejects a circular limiting chain", () => {
    const a: CollectionInput = { id: "a", name: "A", type: "DEVICE", limitingCollectionId: "b", rules: [win10Query] };
    const b: CollectionInput = { id: "b", name: "B", type: "DEVICE", limitingCollectionId: "a", rules: [win10Query] };
    expect(() => resolveCollectionMembers("a", ctxWith([a, b], {}))).toThrow(/Circular limiting/);
  });

  it("rejects circular include references", () => {
    const a: CollectionInput = { id: "a", name: "A", type: "DEVICE", limitingCollectionId: "all", rules: [{ ruleType: "INCLUDE", ruleValue: { collectionId: "b" } }] };
    const b: CollectionInput = { id: "b", name: "B", type: "DEVICE", limitingCollectionId: "all", rules: [{ ruleType: "INCLUDE", ruleValue: { collectionId: "a" } }] };
    expect(() => resolveCollectionMembers("a", ctxWith([a, b], {}))).toThrow(/Circular collection reference/);
  });

  it("rejects an unknown collection", () => {
    expect(() => resolveCollectionMembers("nope", ctxWith([], {}))).toThrow(/Unknown collection/);
  });
});