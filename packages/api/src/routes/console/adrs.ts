import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { evaluateADR } from "@sccm/engine";

const CreateADRSpec = z.object({
  name: z.string().min(1),
  classifications: z.array(z.enum([
    "SecurityUpdates", "CriticalUpdates", "FeaturePacks", "ServicePacks",
    "Tools", "UpdateRollups", "Updates", "Drivers"
  ])),
  severities: z.array(z.enum(["Critical", "Important", "Moderate", "Low"])),
  maxAgeDays: z.number().int().min(1).default(30),
  autoDeploy: z.boolean().default(false),
});

export async function adrRoutes(app: FastifyInstance) {
  app.get("/adrs", async () => {
    const data = await app.db.automaticDeploymentRule.findMany({
      orderBy: { name: "asc" },
    });
    return { data };
  });

  app.post("/adrs", async (request, reply) => {
    const body = CreateADRSpec.parse(request.body);
    if (await app.db.automaticDeploymentRule.findUnique({ where: { name: body.name } })) {
      return reply.status(409).send({ error: `ADR "${body.name}" already exists` });
    }
    const created = await app.db.automaticDeploymentRule.create({ data: body });
    return reply.status(201).send(created);
  });

  app.post("/adrs/:id/run", async (request, reply) => {
    const { id } = request.params as { id: string };
    const rule = await app.db.automaticDeploymentRule.findUnique({ where: { id } });
    if (!rule) return reply.status(404).send({ error: "ADR not found" });

    const catalogue = await app.db.update.findMany({ where: { synced: true } });
    const matchedIds = evaluateADR(
      {
        classifications: rule.classifications,
        severities: rule.severities,
        maxAgeDays: rule.maxAgeDays,
      },
      catalogue.map((u) => ({
        id: u.id,
        classification: u.classification,
        severity: u.severity,
        releaseDate: u.releaseDate,
        isSuperseded: u.isSuperseded,
      })),
      app.clock.now()
    );

    await app.db.automaticDeploymentRule.update({
      where: { id },
      data: { lastRunAt: app.clock.now() },
    });

    await app.db.logEntry.create({
      data: {
        component: "SMS_RULE_ENGINE",
        level: "INFO",
        file: "ruleengine.log",
        severity: 1,
        message: `ADR "${rule.name}" evaluated: ${matchedIds.length} updates matched.`,
        timestamp: app.clock.now(),
      },
    });

    return { matchedCount: matchedIds.length, matchedIds };
  });
}