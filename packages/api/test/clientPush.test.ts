import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("POST /api/console/devices/:id/client-push", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it("queues a client push without changing device state", async () => {
    const device = await app.db.device.findFirst({ where: { resourceId: { not: null }, clientState: "NO_CLIENT" } });
    if (!device) throw new Error("Seed missing discovered device");

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${device.id}/client-push` });
    expect(res.statusCode).toBe(200);
    expect(res.json().result).toBe("SUCCESS");

    const after = await app.db.device.findUnique({ where: { id: device.id } });
    expect(after?.clientPushRequestedAt).not.toBeNull();
    expect(after?.clientState).toBe("NO_CLIENT"); // the agent changes state, not the console

  });

  it("fails if device is already managed", async () => {
    const target = await app.db.device.findFirst({
      where: { resourceId: { not: null }, clientState: "NO_CLIENT", clientPushRequestedAt: null },
    });
    if (!target) throw new Error("Seed missing second discovered device");
    await app.db.device.update({ where: { id: target.id }, data: { clientState: "ACTIVE" } });

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${target.id}/client-push` });
    expect(res.json().result).toBe("ALREADY_INSTALLED");
  });

  it("fails if device is undiscovered (no resourceId)", async () => {
    const device = await app.db.device.findFirst({ where: { resourceId: null } });
    if (!device) throw new Error("Seed missing undiscovered device");

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${device.id}/client-push` });
    expect(res.statusCode).toBe(200);
    expect(res.json().result).toBe("UNDISCOVERED");
  });

  it("returns 404 for non-existent device", async () => {
    const res = await app.inject({ method: "POST", url: "/api/console/devices/non-existent-id-12345/client-push" });
    expect(res.statusCode).toBe(404);
  });
});