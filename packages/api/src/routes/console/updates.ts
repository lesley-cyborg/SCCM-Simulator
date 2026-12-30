import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { PaginationQuerySchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";

const UpdatesQuerySchema = PaginationQuerySchema.extend({
  classification: z.string().optional(),
  severity: z.string().optional(),
});

export async function updateRoutes(app: FastifyInstance) {
  app.get("/updates", async (request) => {
    const query = UpdatesQuerySchema.parse(request.query);
    const window = paginate({ page: query.page, pageSize: query.pageSize });
    
    const where: any = { synced: true };
    if (query.classification) where.classification = query.classification;
    if (query.severity) where.severity = query.severity;

    const [data, total] = await app.db.$transaction([
      app.db.update.findMany({
        where,
        skip: window.skip,
        take: window.take,
        orderBy: { releaseDate: "desc" },
      }),
      app.db.update.count({ where }),
    ]);

    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.get("/updates/:id/compliance", async (request, reply) => {
    const { id } = request.params as { id: string };
    const update = await app.db.update.findUnique({ where: { id } });
    if (!update) return reply.status(404).send({ error: "Update not found" });

    const states = await app.db.deviceUpdateState.findMany({
      where: { updateId: id },
      include: { device: { select: { name: true, os: true } } },
    });

    const summary = {
      total: states.length,
      installed: states.filter((s) => s.state === "Installed").length,
      required: states.filter((s) => s.state === "Required").length,
      unknown: states.filter((s) => s.state === "Unknown").length,
      failed: states.filter((s) => s.state === "Failed").length,
    };

    return { update, summary, states };
  });
}