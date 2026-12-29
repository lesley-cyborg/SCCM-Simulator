import type { FastifyInstance } from "fastify";
import { CreateApplicationSchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";
import { PaginationQuerySchema } from "@sccm/shared";

export async function applicationRoutes(app: FastifyInstance) {
  app.get("/applications", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.application.findMany({ skip: window.skip, take: window.take, orderBy: { name: "asc" } }),
      app.db.application.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.post("/applications", async (request, reply) => {
    const body = CreateApplicationSchema.parse(request.body);
    if (await app.db.application.findUnique({ where: { name: body.name } })) {
      return reply.status(409).send({ error: `Application "${body.name}" already exists` });
    }
    const created = await app.db.application.create({ data: body });
    return reply.status(201).send(created);
  });

  app.get("/applications/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const application = await app.db.application.findUnique({
      where: { id },
      include: { deploymentTypes: { include: { content: true } }, deployments: true },
    });
    if (!application) return reply.status(404).send({ error: "Application not found" });
    return application;
  });
}