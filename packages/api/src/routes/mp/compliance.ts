import type { FastifyInstance } from "fastify";
import { MpPolicyQuerySchema } from "@sccm/shared";
import { z } from "zod";

export async function mpComplianceRoutes(app: FastifyInstance) {
  app.get("/compliance/policy", async (request, reply) => {
    const query = MpPolicyQuerySchema.parse(request.query);
    const device = await app.db.device.findUnique({ where: { name: query.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const memberships = await app.db.collectionMember.findMany({ where: { deviceId: device.id } });
    const collectionIds = memberships.map((m) => m.collectionId);

    const deployments = await app.db.baselineDeployment.findMany({
      where: { collectionId: { in: collectionIds } },
      include: {
        baseline: {
          include: {
            configItems: { include: { configItem: { include: { rules: true } } } },
          },
        },
      },
    });

    const policy = deployments.map((d: any) => ({
      deploymentId: d.id,
      baselineId: d.baseline.id,
      baselineName: d.baseline.name,
      remediationEnabled: d.remediationEnabled,
      rules: d.baseline.configItems.flatMap((ci: any) => 
        ci.configItem.rules.map((r: any) => ({
          ruleId: r.id,
          configItemId: ci.configItem.id,
          configItemName: ci.configItem.name,
          factField: r.factField,
          operator: r.operator,
          expectedValue: r.expectedValue,
        }))
      ),
    }));

    return { policy };
  });

  app.post("/compliance/report", async (request, reply) => {
    const body = z.object({
      name: z.string().min(1),
      baselineId: z.string().min(1),
      configItemId: z.string().min(1),
      isCompliant: z.boolean(),
      actualValue: z.any(),
      remediationAttempted: z.boolean().default(false),
    }).parse(request.body);

    const device = await app.db.device.findUnique({ where: { name: body.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const now = app.clock.now();

    await app.db.deviceCompliance.upsert({
      where: { 
        deviceId_baselineId_configItemId: { 
          deviceId: device.id, 
          baselineId: body.baselineId, 
          configItemId: body.configItemId 
        } 
      },
      update: {
        isCompliant: body.isCompliant,
        lastEvaluated: now,
        remediationAttempted: body.remediationAttempted,
      },
      create: {
        deviceId: device.id,
        baselineId: body.baselineId,
        configItemId: body.configItemId,
        isCompliant: body.isCompliant,
        lastEvaluated: now,
        remediationAttempted: body.remediationAttempted,
      },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: device.id,
        component: "DCMAgent",
        level: body.isCompliant ? "INFO" : "WARNING",
        file: "DCMAgent.log",
        severity: body.isCompliant ? 1 : 2,
        message: `Evaluated ${body.configItemId}: Compliant=${body.isCompliant}, Actual=${JSON.stringify(body.actualValue)}`,
        timestamp: now,
      },
    });

    return { ok: true };
  });

  app.post("/compliance/remediate", async (request, reply) => {
    const body = z.object({
      name: z.string().min(1),
      configItemId: z.string().min(1),
      factField: z.string().min(1),
      newValue: z.any(),
    }).parse(request.body);

    const device = await app.db.device.findUnique({ where: { name: body.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const updateData: any = { lastFactScan: app.clock.now() };
    updateData[body.factField] = body.newValue;

    await app.db.deviceFacts.update({
      where: { deviceId: device.id },
      data: updateData,
    });

    await app.db.logEntry.create({
      data: {
        deviceId: device.id,
        component: "DCMAgent",
        level: "INFO",
        file: "DCMAgent.log",
        severity: 1,
        message: `Remediation successful: set ${body.factField} to ${JSON.stringify(body.newValue)}`,
        timestamp: app.clock.now(),
      },
    });

    return { ok: true };
  });

  app.get("/device-facts", async (request, reply) => {
    const query = MpPolicyQuerySchema.parse(request.query);
    const device = await app.db.device.findUnique({ 
      where: { name: query.name },
      include: { deviceFacts: true }
    });
    if (!device || !device.deviceFacts) return reply.status(404).send({ error: "Device or facts not found" });

    return {
      firewallEnabled: device.deviceFacts.firewallEnabled,
      bitlockerEnabled: device.deviceFacts.bitlockerEnabled,
      localAdminsCount: device.deviceFacts.localAdminsCount,
    };
  });
}