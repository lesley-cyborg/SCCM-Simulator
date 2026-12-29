import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("monitoring console API", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns client status summary", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/client-status" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(50);
    expect(body.inactive).toBeGreaterThanOrEqual(1); // NT-WS-037 fixture
    expect(typeof body.active).toBe("number");
    expect(typeof body.inactive).toBe("number");
    expect(typeof body.noClient).toBe("number");
  });

  it("returns paginated logs with filters", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/logs?pageSize=10" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeLessThanOrEqual(10);
    expect(body.total).toBeGreaterThanOrEqual(0);
  });

  it("filters logs by file", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/logs?file=ccmsetup.log" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    body.data.forEach((log: any) => {
      expect(log.file).toBe("ccmsetup.log");
    });
  });
});
