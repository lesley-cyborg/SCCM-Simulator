import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../src/server.js";

const NAME = "P2 Wizard Test";

describe("collection create and rule editing", () => {
  let app: FastifyInstance;
  let allSystemsId: string;
  let createdId: string;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    await app.db.collection.deleteMany({ where: { name: NAME } });
    allSystemsId = (await app.db.collection.findUnique({ where: { name: "All Systems" } }))!.id;
  });

  afterAll(async () => {
    await app.db.collection.deleteMany({ where: { name: NAME } });
    await app.close();
  });

  it("creates a collection with a query rule", async () => {
    const res = await app.inject({
      method: "POST", url: "/api/console/collections",
      payload: {
        name: NAME, type: "DEVICE", limitingCollectionId: allSystemsId,
        rules: [{ ruleType: "QUERY", ruleValue: { join: "AND", conditions: [{ field: "os", operator: "contains", value: "Windows 10" }] } }],
      },
    });
    expect(res.statusCode).toBe(201);
    createdId = res.json().id;
    expect(res.json().rules).toHaveLength(1);
  });

  it("rejects a duplicate name with 409", async () => {
    const res = await app.inject({ method: "POST", url: "/api/console/collections", payload: { name: NAME, type: "DEVICE" } });
    expect(res.statusCode).toBe(409);
  });

  it("rejects an unknown limiting collection with 409", async () => {
    const res = await app.inject({ method: "POST", url: "/api/console/collections", payload: { name: `${NAME} 2`, type: "DEVICE", limitingCollectionId: "ghost" } });
    expect(res.statusCode).toBe(409);
  });

  it("rejects a self-referencing include rule with 409", async () => {
    const res = await app.inject({
      method: "PUT", url: `/api/console/collections/${createdId}/rules`,
      payload: { rules: [{ ruleType: "INCLUDE", ruleValue: { collectionId: createdId } }] },
    });
    expect(res.statusCode).toBe(409);
  });

  it("replaces rules and evaluation reflects them", async () => {
    const device = await app.db.device.findUnique({ where: { name: "NT-WS-003" } });
    const put = await app.inject({
      method: "PUT", url: `/api/console/collections/${createdId}/rules`,
      payload: { rules: [{ ruleType: "DIRECT", ruleValue: { resourceId: device!.resourceId } }] },
    });
    expect(put.statusCode).toBe(200);
    const evalRes = await app.inject({ method: "POST", url: `/api/console/collections/${createdId}/evaluate` });
    expect(evalRes.json().total).toBe(1);
  });
});