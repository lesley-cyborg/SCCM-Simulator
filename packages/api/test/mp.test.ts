import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

describe("management point API", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    
    // Reset state for the devices we use, ensuring idempotent test runs
    const testDevices = ["NT-WS-002", "NT-WS-004", "NT-WS-006", "NT-WS-008", "NT-WS-009", "NT-WS-036"];
    await app.db.device.updateMany({
      where: { name: { in: testDevices } },
      data: { clientState: "NO_CLIENT", clientPushRequestedAt: null, clientInstalledAt: null }
    });
    await app.db.logEntry.deleteMany({
      where: { device: { name: { in: testDevices } } }
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("reports no pending install before a push is queued", async () => {
    const res = await app.inject({ method: "GET", url: "/api/mp/clientinstall?name=NT-WS-002" });
    expect(res.statusCode).toBe(200);
    expect(res.json().pending).toBe(false);
  });

  it("reports pending install with the management point after a console push", async () => {
    const device = await app.db.device.findUnique({ where: { name: "NT-WS-002" } });
    const push = await app.inject({ method: "POST", url: `/api/console/devices/${device!.id}/client-push` });
    expect(push.json().result).toBe("SUCCESS");

    const res = await app.inject({ method: "GET", url: "/api/mp/clientinstall?name=NT-WS-002" });
    const body = res.json();
    expect(body.pending).toBe(true);
    expect(body.managementPoint).toBe("mp.novatide.local");
  });

  it("completes installation, activates the device and writes ddm.log", async () => {
    const res = await app.inject({ method: "POST", url: "/api/mp/clientinstall/complete", payload: { name: "NT-WS-002" } });
    expect(res.statusCode).toBe(200);

    const device = await app.db.device.findUnique({ where: { name: "NT-WS-002" } });
    expect(device?.clientState).toBe("ACTIVE");
    expect(device?.clientInstalledAt).not.toBeNull();

    const logs = await app.db.logEntry.findMany({ where: { device: { name: "NT-WS-002" }, file: "ddm.log" } });
    expect(logs.length).toBeGreaterThan(0);
  });

  it("rejects a second completion with 409", async () => {
    const res = await app.inject({ method: "POST", url: "/api/mp/clientinstall/complete", payload: { name: "NT-WS-002" } });
    expect(res.statusCode).toBe(409);
  });

  it("rejects heartbeat from a device with no client", async () => {
    const res = await app.inject({ method: "POST", url: "/api/mp/heartbeat", payload: { name: "NT-WS-004" } });
    expect(res.statusCode).toBe(409);
  });

  it("accepts heartbeat from an installed client and returns the poll interval", async () => {
    const res = await app.inject({ method: "POST", url: "/api/mp/heartbeat", payload: { name: "NT-WS-002" } });
    expect(res.statusCode).toBe(200);
    expect(res.json().nextPollMins).toBe(60);

    const device = await app.db.device.findUnique({ where: { name: "NT-WS-002" } });
    expect(device?.lastHeartbeatAt).not.toBeNull();
  });

  it("appends client log entries", async () => {
    const deviceName = "NT-WS-008"; // Use a fresh device for this test
    const countBefore = await app.db.logEntry.count({ where: { device: { name: deviceName } } });

    const at = new Date("2026-01-02T00:00:00Z").toISOString();
    const res = await app.inject({
      method: "POST",
      url: "/api/mp/logs",
      payload: { name: deviceName, entries: [{ file: "ccmsetup.log", severity: 1, message: "test line", at }] },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().written).toBe(1);

    const countAfter = await app.db.logEntry.count({ where: { device: { name: deviceName } } });
    expect(countAfter).toBe(countBefore + 1);
  });

  it("reports client state and access flag so agents can rehydrate", async () => {
    // NT-WS-009 is untouched by the install tests above
    const res = await app.inject({ method: "GET", url: "/api/mp/clientinstall?name=NT-WS-009" });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.clientState).toBe("NO_CLIENT");
    expect(body.accessDenied).toBe(false);
  });

  it("flags access-denied devices for the agent", async () => {
    await app.db.device.update({
      where: { name: "NT-WS-036" },
      data: { pushAccessDenied: true, clientState: "NO_CLIENT", clientPushRequestedAt: null },
    });
    const device = await app.db.device.findUnique({ where: { name: "NT-WS-036" } });
    const push = await app.inject({ method: "POST", url: `/api/console/devices/${device!.id}/client-push` });
    expect(push.json().result).toBe("SUCCESS");

    const res = await app.inject({ method: "GET", url: "/api/mp/clientinstall?name=NT-WS-036" });
    const body = res.json();
    expect(body.pending).toBe(true);
    expect(body.accessDenied).toBe(true);
  });

});