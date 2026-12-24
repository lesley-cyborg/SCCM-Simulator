import { describe, it, expect } from "vitest";
import { FakeClock } from "../src/clock/index.js";

describe("FakeClock", () => {
  it("starts at the fixed epoch", () => {
    const clock = new FakeClock();
    expect(clock.now().toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("does not advance on its own", async () => {
    const clock = new FakeClock();
    const before = clock.now().getTime();
    await clock.sleep(0);
    expect(clock.now().getTime()).toBe(before);
  });

  it("advances by exactly the slept duration", async () => {
    const clock = new FakeClock();
    await clock.sleep(90_000);
    expect(clock.now().toISOString()).toBe("2026-01-01T00:01:30.000Z");
  });

  it("advance() moves time without awaiting", () => {
    const clock = new FakeClock();
    clock.advance(60_000);
    expect(clock.now().toISOString()).toBe("2026-01-01T00:01:00.000Z");
  });

  it("returns a copy so callers cannot mutate the clock", () => {
    const clock = new FakeClock();
    const leaked = clock.now();
    leaked.setFullYear(1999);
    expect(clock.now().getUTCFullYear()).toBe(2026);
  });

  it("every() returns a cancellable handle", () => {
    const clock = new FakeClock();
    const stop = clock.every(1000, () => {});
    expect(() => stop()).not.toThrow();
  });
});