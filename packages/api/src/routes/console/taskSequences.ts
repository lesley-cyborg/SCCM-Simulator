import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { paginate } from "@sccm/engine";
import { PaginationQuerySchema } from "@sccm/shared";

const StepSchema = z.object({
  order: z.number().int().min(0),
  stepType: z.enum(["partition", "applyOs", "applyDrivers", "installApplication", "joinDomain", "installClient"]),
  name: z.string().min(1),
  continueOnError: z.boolean().default(false),
  condition: z.any().nullable().default(null),
});

const CreateTaskSequenceSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  bootImageId: z.string().min(1),
  osImageId: z.string().min(1),
  steps: z.array(StepSchema).min(1),
});

const DeployTaskSequenceSchema = z.object({
  collectionId: z.string().min(1),
  pxePassword: z.string().optional().nullable(),
});

export async function taskSequenceRoutes(app: FastifyInstance) {
  app.get("/taskSequences", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.taskSequence.findMany({
        skip: window.skip,
        take: window.take,
        orderBy: { name: "asc" },
        include: { bootImage: true, osImage: true, steps: { orderBy: { order: "asc" } } },
      }),
      app.db.taskSequence.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.get("/taskSequences/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const ts = await app.db.taskSequence.findUnique({
      where: { id },
      include: {
        bootImage: true,
        osImage: true,
        steps: { orderBy: { order: "asc" } },
        deployments: { include: { collection: true } },
      },
    });
    if (!ts) return reply.status(404).send({ error: "Task sequence not found" });
    return ts;
  });

  app.post("/taskSequences", async (request, reply) => {
    const body = CreateTaskSequenceSchema.parse(request.body);
    if (await app.db.taskSequence.findUnique({ where: { name: body.name } })) {
      return reply.status(409).send({ error: `Task sequence "${body.name}" already exists` });
    }
    const created = await app.db.taskSequence.create({
      data: {
        name: body.name,
        description: body.description,
        bootImageId: body.bootImageId,
        osImageId: body.osImageId,
        steps: { create: body.steps.map((s) => ({ ...s, condition: s.condition as any })) },
      },
      include: { steps: { orderBy: { order: "asc" } } },
    });
    return reply.status(201).send(created);
  });

  app.post("/taskSequences/:id/deploy", async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = DeployTaskSequenceSchema.parse(request.body);

    // Safeguard: prevent deploying to "All Systems"
    const collection = await app.db.collection.findUnique({ where: { id: body.collectionId } });
    if (collection?.name === "All Systems") {
      return reply.status(400).send({ error: "Task sequences cannot be deployed to 'All Systems'." });
    }

    const deployment = await app.db.taskSequenceDeployment.create({
      data: {
        taskSequenceId: id,
        collectionId: body.collectionId,
        pxePassword: body.pxePassword ?? null,
      },
      include: { collection: true },
    });
    return reply.status(201).send(deployment);
  });

  app.get("/taskSequences/:id/runs", async (request) => {
    const { id } = request.params as { id: string };
    const runs = await app.db.taskSequenceRun.findMany({
      where: { taskSequenceId: id },
      include: { device: { select: { name: true } } },
      orderBy: { startedAt: "desc" },
      take: 50,
    });
    return { runs };
  });

  // Supporting routes for wizard dropdowns
  app.get("/bootImages", async () => {
    const data = await app.db.bootImage.findMany({ orderBy: { name: "asc" } });
    return { data };
  });

  app.get("/osImages", async () => {
    const data = await app.db.osImage.findMany({ orderBy: { name: "asc" } });
    return { data };
  });
}