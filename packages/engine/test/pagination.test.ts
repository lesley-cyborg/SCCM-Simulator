import { describe, it, expect } from "vitest";
import { paginate } from "../src/pagination.js";

describe("paginate", () => {
  it("computes skip and take for the first page", () => {
    const result = paginate({ page: 1, pageSize: 50 });
    expect(result.skip).toBe(0);
    expect(result.take).toBe(50);
  });

  it("computes skip for later pages", () => {
    const result = paginate({ page: 3, pageSize: 25 });
    expect(result.skip).toBe(50);
    expect(result.take).toBe(25);
  });

  it("rejects a page below 1", () => {
    expect(() => paginate({ page: 0, pageSize: 50 })).toThrow();
  });

  it("rejects a pageSize above the maximum", () => {
    expect(() => paginate({ page: 1, pageSize: 101 })).toThrow();
  });
});