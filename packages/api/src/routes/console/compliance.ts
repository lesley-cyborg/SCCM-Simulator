import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { paginate } from "@sccm/engine";
import { PaginationQuerySchema } from "@sccm/shared";

const CreateBaselineSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  evaluationIntervalMins: z.number().int().min(1).default(1440),
  configItemIds: z.array(z.string().min(1)),
});

const DeployBaselineSchema = z.object({
  collectionId: z.string().min(1),
  remediationEnabled: z.boolean().default(false),
});

export async function complianceRoutes(app: FastifyInstance) {
  app.get("/baselines", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.baseline.findMany({ 
        skip: window.skip, 
        take: window.take, 
        orderBy: { name: "asc" },
        include: { configItems: { include: { configItem: true } } }
      }),
      app.db.baseline.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.post("/baselines", async (request, reply) => {
    const body = CreateBaselineSchema.parse(request.body);
    if (await app.db.baseline.findUnique({ where: { name: body.name } })) {
      return reply.status(409).send({ error: `Baseline "${body.name}" already exists` });
    }
    const created = await app.db.baseline.create({
      data: {
        name: body.name,
        description: body.description,
        evaluationIntervalMins: body.evaluationIntervalMins,
        configItems: { create: body.configItemIds.map((id) => ({ configItemId: id })) },
      },
      include: { configItems: { include: { configItem: true } } },
    });
    return reply.status(201).send(created);
  });

  app.post("/baselines/:id/deploy", async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = DeployBaselineSchema.parse(request.body);
    
    const deployment = await app.db.baselineDeployment.create({
      data: {
        baselineId: id,
        collectionId: body.collectionId,
        remediationEnabled: body.remediationEnabled,
      },
    });
    return reply.status(201).send(deployment);
  });

  app.get("/baselines/:id/compliance", async (request, reply) => {
    const { id } = request.params as { id: string };
    const complianceRecords = await app.db.deviceCompliance.findMany({
      where: { baselineId: id },
      include: { 
        device: { select: { name: true } },
        configItem: { select: { name: true } }
      },
    });
    
    // This is the correct place for the summary block
    const summary = {
      total: complianceRecords.length,
      compliant: complianceRecords.filter((c: any) => c.isCompliant).length,
      nonCompliant: complianceRecords.filter((c: any) => !c.isCompliant).length,
    };

    return { summary, compliance: complianceRecords };
  });
}