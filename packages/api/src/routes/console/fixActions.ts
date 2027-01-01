import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { planContentDistribution } from "@sccm/engine";

const DistributeContentSchema = z.object({
  contentId: z.string().min(1),
});

const InstallClientSchema = z.object({
  deviceId: z.string().min(1),
});

const CreateMaintenanceWindowSchema = z.object({
  collectionId: z.string().min(1),
  name: z.string().min(1),
  dayOfWeek: z.number().int().min(0).max(6).nullable(),
  startHour: z.number().int().min(0).max(23),
  durationMins: z.number().int().min(1),
});

const ToggleRemediationSchema = z.object({
  deploymentId: z.string().min(1),
  enabled: z.boolean(),
});

const MarkAgentOnlineSchema = z.object({
  deviceId: z.string().min(1),
});

const FixTsRunSchema = z.object({
  runId: z.string().min(1),
  variableName: z.string().min(1),
  variableValue: z.string(),
});

export async function fixActionRoutes(app: FastifyInstance) {
  // Distribute content to all DPs
  app.post("/contents/distribute", async (request, reply) => {
    const body = DistributeContentSchema.parse(request.body);
    const content = await app.db.content.findUnique({ where: { id: body.contentId } });
    if (!content) return reply.status(404).send({ error: "Content not found" });

    const dps = await app.db.siteSystem.findMany({ where: { role: "DP" } });
    if (dps.length === 0) return reply.status(400).send({ error: "No distribution points available" });

    const plan = planContentDistribution(
      { id: content.id, sizeBytes: content.sizeBytes },
      dps.map((dp) => ({ dpId: dp.id }))
    );

    for (const item of plan) {
      await app.db.distributionPointContent.upsert({
        where: { contentId_siteSystemId: { contentId: item.contentId, siteSystemId: item.dpId } },
        update: { status: "DISTRIBUTING", progress: 0 },
        create: { contentId: item.contentId, siteSystemId: item.dpId, status: "DISTRIBUTING", progress: 0 },
      });

      // Schedule completion using the clock
      (async () => {
        await app.clock.sleep(item.delayMs);
        await app.db.distributionPointContent.update({
          where: { contentId_siteSystemId: { contentId: item.contentId, siteSystemId: item.dpId } },
          data: { status: "DISTRIBUTED", progress: 100 },
        });
        await app.db.logEntry.create({
          data: {
            component: "SMS_DISTRIBUTION_MANAGER",
            level: "INFO",
            file: "distmgr.log",
            severity: 1,
            message: `Content ${content.name} successfully distributed to DP ${item.dpId}`,
            timestamp: app.clock.now(),
          },
        });
      })();
    }

    await app.db.logEntry.create({
      data: {
        component: "SMS_DISTRIBUTION_MANAGER",
        level: "INFO",
        file: "distmgr.log",
        severity: 1,
        message: `Content distribution initiated for ${content.name} to ${dps.length} DP(s)`,
        timestamp: app.clock.now(),
      },
    });

    return { distributed: true, dpCount: dps.length };
  });

  // Install client on a device
  app.post("/devices/install-client", async (request, reply) => {
    const body = InstallClientSchema.parse(request.body);
    const device = await app.db.device.findUnique({ where: { id: body.deviceId } });
    if (!device) return reply.status(404).send({ error: "Device not found" });

    await app.db.device.update({
      where: { id: body.deviceId },
      data: { clientPushRequestedAt: app.clock.now() },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: device.id,
        component: "SMS_CLIENT_CONNECTION_MANAGER",
        level: "INFO",
        file: "ccmsetup.log",
        severity: 1,
        message: `Client installation requested for ${device.name}`,
        timestamp: app.clock.now(),
      },
    });

    return { requested: true };
  });

  // Create maintenance window
  app.post("/maintenance-windows", async (request, reply) => {
    const body = CreateMaintenanceWindowSchema.parse(request.body);
    const collection = await app.db.collection.findUnique({ where: { id: body.collectionId } });
    if (!collection) return reply.status(404).send({ error: "Collection not found" });

    const mw = await app.db.maintenanceWindow.create({
      data: {
        name: body.name,
        collectionId: body.collectionId,
        dayOfWeek: body.dayOfWeek,
        startHour: body.startHour,
        durationMins: body.durationMins,
      },
    });

    await app.db.logEntry.create({
      data: {
        component: "SMS_COLLECTION_EVALUATOR",
        level: "INFO",
        file: "colleval.log",
        severity: 1,
        message: `Maintenance window "${body.name}" created for collection "${collection.name}"`,
        timestamp: app.clock.now(),
      },
    });

    return mw;
  });

  // Toggle remediation on baseline deployment
  app.post("/baseline-deployments/toggle-remediation", async (request, reply) => {
    const body = ToggleRemediationSchema.parse(request.body);
    const deployment = await app.db.baselineDeployment.findUnique({ where: { id: body.deploymentId } });
    if (!deployment) return reply.status(404).send({ error: "Deployment not found" });

    await app.db.baselineDeployment.update({
      where: { id: body.deploymentId },
      data: { remediationEnabled: body.enabled },
    });

    await app.db.logEntry.create({
      data: {
        component: "SMS_CONFIGURATION_MANAGER",
        level: "INFO",
        file: "DCMAgent.log",
        severity: 1,
        message: `Remediation ${body.enabled ? "enabled" : "disabled"} for baseline deployment ${body.deploymentId}`,
        timestamp: app.clock.now(),
      },
    });

    return { updated: true };
  });

  // Mark agent online
  app.post("/devices/mark-online", async (request, reply) => {
    const body = MarkAgentOnlineSchema.parse(request.body);
    const device = await app.db.device.findUnique({ where: { id: body.deviceId } });
    if (!device) return reply.status(404).send({ error: "Device not found" });

    await app.db.device.update({
      where: { id: body.deviceId },
      data: { agentOffline: false },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: device.id,
        component: "SMS_CLIENT_CONNECTION_MANAGER",
        level: "INFO",
        file: "ddm.log",
        severity: 1,
        message: `Device ${device.name} marked online. Next heartbeat will update status.`,
        timestamp: app.clock.now(),
      },
    });

    return { marked: true };
  });

  // Fix TS run variable
  app.post("/task-sequence-runs/fix-variable", async (request, reply) => {
    const body = FixTsRunSchema.parse(request.body);
    const run = await app.db.taskSequenceRun.findUnique({ where: { id: body.runId } });
    if (!run) return reply.status(404).send({ error: "Run not found" });

    const variables = { ...(run.variables as any), [body.variableName]: body.variableValue };

    await app.db.taskSequenceRun.update({
      where: { id: body.runId },
      data: { variables: variables as any },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: run.deviceId,
        component: "TSManager",
        level: "INFO",
        file: "smsts.log",
        severity: 1,
        message: `Variable ${body.variableName} updated to ${body.variableValue}`,
        timestamp: app.clock.now(),
      },
    });

    return { updated: true };
  });
}