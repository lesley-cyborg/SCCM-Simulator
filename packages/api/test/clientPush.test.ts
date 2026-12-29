import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("POST /api/console/devices/:id/client-push", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    
    // Reset state for the devices we use, ensuring idempotent test runs
    const testDevices = ["NT-WS-010", "NT-WS-011", "NT-WS-041"];
    await app.db.device.updateMany({
      where: { name: { in: testDevices } },
      data: { 
        clientState: "NO_CLIENT", 
        clientPushRequestedAt: null, 
        clientInstalledAt: null,
        lastHeartbeatAt: null
      }
    });
    await app.db.logEntry.deleteMany({
      where: { device: { name: { in: testDevices } } }
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("queues a client push without changing device state", async () => {
    const device = await app.db.device.findUnique({ where: { name: "NT-WS-010" } });
    if (!device) throw new Error("Seed missing NT-WS-010");

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${device.id}/client-push` });
    expect(res.statusCode).toBe(200);
    expect(res.json().result).toBe("SUCCESS");

    const after = await app.db.device.findUnique({ where: { id: device.id } });
    expect(after?.clientPushRequestedAt).not.toBeNull();
    expect(after?.clientState).toBe("NO_CLIENT");
  });

  it("fails if device is already managed", async () => {
    const target = await app.db.device.findUnique({ where: { name: "NT-WS-011" } });
    if (!target) throw new Error("Seed missing NT-WS-011");
    
    // Manually set it to ACTIVE for this specific test
    await app.db.device.update({ where: { id: target.id }, data: { clientState: "ACTIVE" } });

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${target.id}/client-push` });
    expect(res.json().result).toBe("ALREADY_INSTALLED");
  });

  it("fails if device is undiscovered (no resourceId)", async () => {
    const device = await app.db.device.findUnique({ where: { name: "NT-WS-041" } });
    if (!device) throw new Error("Seed missing NT-WS-041");

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${device.id}/client-push` });
    expect(res.statusCode).toBe(200);
    expect(res.json().result).toBe("UNDISCOVERED");
  });

  it("returns 404 for non-existent device", async () => {
    const res = await app.inject({ method: "POST", url: "/api/console/devices/non-existent-id-12345/client-push" });
    expect(res.statusCode).toBe(404);
  });
});