import type { FastifyInstance } from "fastify";
import { CreateDeploymentTypeSchema } from "@sccm/shared";

export async function deploymentTypeRoutes(app: FastifyInstance) {
  app.get("/deploymentTypes", async (request) => {
    const { applicationId } = request.query as { applicationId?: string };
    const where = applicationId ? { applicationId } : {};
    const data = await app.db.deploymentType.findMany({
      where,
      include: { content: true },
      orderBy: { name: "asc" },
    });
    return { data };
  });

  app.post("/deploymentTypes", async (request, reply) => {
    const body = CreateDeploymentTypeSchema.parse(request.body);
    const created = await app.db.deploymentType.create({
      data: { 
        ...body, 
        requirements: body.requirements as any // Cast to satisfy Prisma's strict Json type
      },
      include: { content: true },
    });
    return reply.status(201).send(created);
  });
}