import type { FastifyInstance } from "fastify";
import { PaginationQuerySchema, CollectionIdParamsSchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";
import { evaluateCollection } from "../../services/collectionEvaluation.js";
import { CollectionRuleError } from "@sccm/engine";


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

  
}