import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

const TEST_COLLECTION = "P2 Test - Windows 10";

describe("collection evaluation", () => {
  let app: FastifyInstance;
  let allSystemsId: string;
  let collectionId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();

    await app.db.collection.deleteMany({ where: { name: { in: [TEST_COLLECTION, "P2 Cycle A", "P2 Cycle B"] } } });
    await app.db.device.update({ where: { name: "NT-WS-001" }, data: { os: "Windows 11 24H2" } });

    const allSystems = await app.db.collection.findUnique({ where: { name: "All Systems" } });
    allSystemsId = allSystems!.id;

    const created = await app.db.collection.create({
      data: {
        name: TEST_COLLECTION,
        type: "DEVICE",
        limitingCollectionId: allSystemsId,
        rules: {
          create: [{
            ruleType: "QUERY",
            ruleValue: { join: "AND", conditions: [{ field: "os", operator: "contains", value: "Windows 10" }] },
          }],
        },
      },
    });
    collectionId = created.id;
  });

  afterAll(async () => {
    await app.db.collection.deleteMany({ where: { name: { in: [TEST_COLLECTION, "P2 Cycle A", "P2 Cycle B"] } } });
    await app.db.device.update({ where: { name: "NT-WS-001" }, data: { os: "Windows 11 24H2" } });
    await app.close();
  });

  it("evaluates a query collection against its limiting collection", async () => {
    const res = await app.inject({ method: "POST", url: `/api/console/collections/${collectionId}/evaluate` });
    expect(res.statusCode).toBe(200);
    expect(res.json().total).toBe(10); // every 5th seeded device is Windows 10

    const members = await app.inject({ method: "GET", url: `/api/console/collections/${collectionId}/members` });
    expect(members.json().total).toBe(10);
  });

  it("updates membership after a device property changes", async () => {
    await app.db.device.update({ where: { name: "NT-WS-001" }, data: { os: "Windows 10 22H2" } });
    const res = await app.inject({ method: "POST", url: `/api/console/collections/${collectionId}/evaluate` });
    expect(res.json().added).toBe(1);
    expect(res.json().total).toBe(11);
  });

  it("writes colleval.log entries for membership changes", async () => {
    const count = await app.db.logEntry.count({ where: { file: "colleval.log" } });
    expect(count).toBeGreaterThan(0);
  });

  it("rejects circular limiting collections with 409 and an error log", async () => {
    const a = await app.db.collection.create({ data: { name: "P2 Cycle A", type: "DEVICE" } });
    const b = await app.db.collection.create({ data: { name: "P2 Cycle B", type: "DEVICE", limitingCollectionId: a.id } });
    await app.db.collection.update({ where: { id: a.id }, data: { limitingCollectionId: b.id } });

    const res = await app.inject({ method: "POST", url: `/api/console/collections/${a.id}/evaluate` });
    expect(res.statusCode).toBe(409);
    expect(res.json().error).toMatch(/Circular limiting/);

    const errors = await app.db.logEntry.count({ where: { file: "colleval.log", severity: 3 } });
    expect(errors).toBeGreaterThan(0);
  });
});