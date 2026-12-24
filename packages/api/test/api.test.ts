import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("console API", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /health returns ok with a clock timestamp", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe("ok");
    expect(typeof body.serverTime).toBe("string");
  });

  it("GET /api/console/devices returns paginated devices", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/devices?pageSize=10" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.length).toBeLessThanOrEqual(10);
    expect(body.total).toBeGreaterThan(0);
    expect(body.pageSize).toBe(10);
  });

  it("rejects an invalid page with 400", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/devices?page=0" });
    expect(res.statusCode).toBe(400);
  });

  it("GET /api/console/collections/:id/members returns All Systems members", async () => {
    const list = await app.inject({ method: "GET", url: "/api/console/collections" });
    const collections = list.json().data;
    const allSystems = collections.find((c: { name: string }) => c.name === "All Systems");
    expect(allSystems).toBeDefined();

    const res = await app.inject({ method: "GET", url: `/api/console/collections/${allSystems.id}/members` });
    expect(res.statusCode).toBe(200);
    expect(res.json().total).toBe(50);
  });

  it("404s for a missing collection", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/collections/999999/members" });
    expect(res.statusCode).toBe(404);
  });
});