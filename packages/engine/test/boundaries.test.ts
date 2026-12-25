import { describe, it, expect } from "vitest";
import { ipToInt, findBoundaryForIp, BoundaryData } from "../src/boundaries.js";

describe("ipToInt", () => {
  it("converts 10.0.0.0 correctly", () => {
    expect(ipToInt("10.0.0.0")).toBe(167772160);
  });
  it("converts 255.255.255.255 correctly without overflowing", () => {
    expect(ipToInt("255.255.255.255")).toBe(4294967295);
  });
  it("throws on invalid IP format", () => {
    expect(() => ipToInt("10.0.0")).toThrow();
  });
  it("throws on invalid IP octet", () => {
    expect(() => ipToInt("999.0.0.0")).toThrow();
  });
});

describe("findBoundaryForIp", () => {
  const boundaries: BoundaryData[] = [
    {
      id: 1,
      type: "IP_RANGE",
      valueStart: "10.0.0.0",
      valueEnd: "10.255.255.255",
      groups: [
        {
          boundaryGroup: {
            id: 10,
            name: "Novatide HQ",
            siteSystems: [{ id: 100, serverName: "mp.novatide.local", role: "MP" }],
          },
        },
      ],
    },
  ];

  it("finds a matching boundary for an IP in range", () => {
    const result = findBoundaryForIp("10.10.1.20", boundaries);
    expect(result).not.toBeNull();
    expect(result?.boundaryGroupName).toBe("Novatide HQ");
    expect(result?.siteSystems[0].role).toBe("MP");
  });

  it("returns null for an IP outside the range", () => {
    const result = findBoundaryForIp("192.168.1.1", boundaries);
    expect(result).toBeNull();
  });
});