import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { paginate } from "@sccm/engine";
import { PaginationQuerySchema } from "@sccm/shared";

const CreateConfigItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  rules: z.array(z.object({
    factField: z.enum(["firewallEnabled", "bitlockerEnabled", "localAdminsCount"]),
    operator: z.enum(["equals", "lessThan", "greaterThan"]),
    expectedValue: z.union([z.string(), z.number(), z.boolean()]),
  })).min(1),
});

export async function configItemRoutes(app: FastifyInstance) {
  app.get("/configItems", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.configItem.findMany({
        skip: window.skip,
        take: window.take,
        orderBy: { name: "asc" },
        include: { rules: true },
      }),
      app.db.configItem.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.get("/configItems/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const ci = await app.db.configItem.findUnique({
      where: { id },
      include: { rules: true, baselines: { include: { baseline: true } } },
    });
    if (!ci) return reply.status(404).send({ error: "Config item not found" });
    return ci;
  });

  app.post("/configItems", async (request, reply) => {
    const body = CreateConfigItemSchema.parse(request.body);
    if (await app.db.configItem.findUnique({ where: { name: body.name } })) {
      return reply.status(409).send({ error: `Config item "${body.name}" already exists` });
    }
    const created = await app.db.configItem.create({
      data: {
        name: body.name,
        description: body.description,
        rules: {
          create: body.rules.map((r) => ({
            factField: r.factField,
            operator: r.operator,
            expectedValue: r.expectedValue as any,
          })),
        },
      },
      include: { rules: true },
    });
    return reply.status(201).send(created);
  });
}