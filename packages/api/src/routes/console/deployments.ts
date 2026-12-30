import type { FastifyInstance } from "fastify";
import { CreateDeploymentSchema, PaginationQuerySchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";
import { compileAndSavePolicy } from "../../services/deploymentPolicy.js";

export async function deploymentRoutes(app: FastifyInstance) {
  app.get("/deployments", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const { applicationId } = request.query as { applicationId?: string };
    const window = paginate(query);
    const where = applicationId ? { applicationId } : {};
    const [data, total] = await app.db.$transaction([
      app.db.deployment.findMany({
        where,
        skip: window.skip,
        take: window.take,
        orderBy: { name: "asc" },
        include: { application: true, collection: true },
      }),
      app.db.deployment.count({ where }),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.post("/deployments", async (request, reply) => {
    const body = CreateDeploymentSchema.parse(request.body);
    const created = await app.db.deployment.create({
      data: {
        ...body,
        deadline: body.deadline ? new Date(body.deadline) : null,
      },
      include: { application: true, collection: true },
    });
    await compileAndSavePolicy(app.db, created.id);
    return reply.status(201).send(created);
  });

  app.get("/deployments/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const deployment = await app.db.deployment.findUnique({
      where: { id },
      include: { application: true, collection: true, policyAssignments: true },
    });
    if (!deployment) return reply.status(404).send({ error: "Deployment not found" });
    return deployment;
  });

  app.post("/deployments/:id/evaluate", async (request) => {
    const { id } = request.params as { id: string };
    await compileAndSavePolicy(app.db, id);
    return { success: true };
  });

    app.get("/deployments/:id/compliance", async (request, reply) => {
    const { id } = request.params as { id: string };
    const deployment = await app.db.deployment.findUnique({ where: { id } });
    if (!deployment) return reply.status(404).send({ error: "Deployment not found" });

    const assignments = await app.db.policyAssignment.findMany({
      where: { deploymentId: id },
      include: { device: { select: { name: true, os: true, clientState: true } } },
      orderBy: { status: "asc" },
    });

    const summary = {
      total: assignments.length,
      success: assignments.filter((a) => a.status === "SUCCESS").length,
      inProgress: assignments.filter((a) => a.status === "IN_PROGRESS").length,
      error: assignments.filter((a) => a.status === "ERROR").length,
      unknown: assignments.filter((a) => a.status === "UNKNOWN").length,
      notApplicable: assignments.filter((a) => a.status === "NOT_APPLICABLE").length,
    };

    return { deployment, summary, assignments };
  });

  
}