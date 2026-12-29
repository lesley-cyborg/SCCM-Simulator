import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("administration console API", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists boundaries with their groups", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/boundaries" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBeGreaterThan(0);
    expect(body.data[0].groups[0].boundaryGroup.name).toBe("Novatide HQ");
  });

  it("lists boundary groups with site systems for content location", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/boundary-groups" });
    expect(res.statusCode).toBe(200);
    const group = res.json().data.find((g: { name: string }) => g.name === "Novatide HQ");
    expect(group).toBeDefined();
    const roles = group.siteSystems.map((s: { siteSystem: { role: string } }) => s.siteSystem.role);
    expect(roles).toContain("MP");
    expect(roles).toContain("DP");
  });

  it("lists client setting profiles with device counts", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/client-settings" });
    expect(res.statusCode).toBe(200);
    const profile = res.json().data[0];
    expect(profile.name).toBe("Default Client Setting");
    expect(profile._count.devices).toBe(50);
  });

  it("rejects invalid pagination with 400", async () => {
    const res = await app.inject({ method: "GET", url: "/api/console/boundaries?page=0" });
    expect(res.statusCode).toBe(400);
  });
});