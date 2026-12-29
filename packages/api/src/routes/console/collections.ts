import type { FastifyInstance } from "fastify";
import { PaginationQuerySchema, CollectionIdParamsSchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";
import { evaluateCollection } from "../../services/collectionEvaluation.js";
import { CollectionRuleError } from "@sccm/engine";
import { CreateCollectionSchema, UpdateCollectionRulesSchema } from "@sccm/shared";
import { validateLimitingChain, validateRuleReferences } from "@sccm/engine";
import { loadContext } from "../../services/collectionEvaluation.js";

export async function collectionRoutes(app: FastifyInstance) {
  app.get("/collections", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.collection.findMany({ skip: window.skip, take: window.take, orderBy: { id: "asc" } }),
      app.db.collection.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.get("/collections/:id/members", async (request, reply) => {
    const params = CollectionIdParamsSchema.parse(request.params);
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);

    const collection = await app.db.collection.findUnique({ where: { id: params.id } });
    if (!collection) {
      return reply.status(404).send({ error: "Collection not found" });
    }

    const [data, total] = await app.db.$transaction([
      app.db.collectionMember.findMany({
        where: { collectionId: params.id },
        skip: window.skip,
        take: window.take,
        orderBy: { id: "asc" },
        include: { device: true, user: true },
      }),
      app.db.collectionMember.count({ where: { collectionId: params.id } }),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.post("/collections/:id/evaluate", async (request, reply) => {
    const params = CollectionIdParamsSchema.parse(request.params);
    try {
      const result = await evaluateCollection(app.db, app.clock, params.id, "MANUAL");
      return { collectionId: params.id, ...result };
    } catch (err) {
      if (err instanceof CollectionRuleError) {
        return reply.status(409).send({ error: err.message });
      }
      throw err;
    }
  });

  app.get("/collections/:id", async (request, reply) => {
    const params = CollectionIdParamsSchema.parse(request.params);
    const collection = await app.db.collection.findUnique({
      where: { id: params.id },
      include: { rules: true, limitingCollection: true },
    });
    if (!collection) return reply.status(404).send({ error: "Collection not found" });
    return collection;
  });

  app.post("/collections", async (request, reply) => {
    const body = CreateCollectionSchema.parse(request.body);
    if (await app.db.collection.findUnique({ where: { name: body.name } })) {
      return reply.status(409).send({ error: `Collection "${body.name}" already exists` });
    }
    const ctx = await loadContext(app.db);
    try {
      validateLimitingChain(body.limitingCollectionId ?? null, ctx.collections);
      validateRuleReferences("__new__", body.rules, ctx.collections);
    } catch (err) {
      if (err instanceof CollectionRuleError) return reply.status(409).send({ error: err.message });
      throw err;
    }
    const created = await app.db.collection.create({
      data: {
        name: body.name,
        type: body.type,
        limitingCollectionId: body.limitingCollectionId ?? null,
        fullEvalIntervalMins: body.fullEvalIntervalMins,
        incrementalEvalIntervalMins: body.incrementalEvalIntervalMins,
        rules: { create: body.rules.map((r) => ({ ruleType: r.ruleType, ruleValue: r.ruleValue as any })) },
      },
      include: { rules: true },
    });
    return reply.status(201).send(created);
  });

  app.put("/collections/:id/rules", async (request, reply) => {
    const params = CollectionIdParamsSchema.parse(request.params);
    const body = UpdateCollectionRulesSchema.parse(request.body);
    if (!(await app.db.collection.findUnique({ where: { id: params.id } }))) {
      return reply.status(404).send({ error: "Collection not found" });
    }
    const ctx = await loadContext(app.db);
    try {
      validateRuleReferences(params.id, body.rules, ctx.collections);
    } catch (err) {
      if (err instanceof CollectionRuleError) return reply.status(409).send({ error: err.message });
      throw err;
    }
    await app.db.$transaction([
      app.db.collectionRule.deleteMany({ where: { collectionId: params.id } }),
      app.db.collectionRule.createMany({
        data: body.rules.map((r) => ({ collectionId: params.id, ruleType: r.ruleType, ruleValue: r.ruleValue as any })),
      }),
    ]);
    return { rules: await app.db.collectionRule.findMany({ where: { collectionId: params.id } }) };
  });


}