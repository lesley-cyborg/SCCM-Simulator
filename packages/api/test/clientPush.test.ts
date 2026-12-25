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

  it("successfully pushes client to a valid unmanaged device", async () => {
    // Fetch a real discovered device from the seed
    const device = await app.db.device.findFirst({ where: { resourceId: { not: null }, clientState: "NO_CLIENT" } });
    if (!device) throw new Error("Seed missing discovered device");

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${device.id}/client-push` });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.result).toBe("SUCCESS");
    expect(body.deviceName).toBe(device.name);

    // Verify DB updated
    const updated = await app.db.device.findUnique({ where: { id: device.id } });
    expect(updated?.clientState).toBe("ACTIVE");
  });

  it("fails if device is already managed", async () => {
    // The previous test made one device ACTIVE. Let's find it.
    const device = await app.db.device.findFirst({ where: { clientState: "ACTIVE" } });
    if (!device) throw new Error("Seed missing active device");

    const res = await app.inject({ method: "POST", url: `/api/console/devices/${device.id}/client-push` });
    expect(res.statusCode).toBe(200);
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