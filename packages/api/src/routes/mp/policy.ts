import type { FastifyInstance } from "fastify";
import { MpPolicyQuerySchema, MpContentQuerySchema, MpInstallCompleteSchema } from "@sccm/shared";

export async function mpPolicyRoutes(app: FastifyInstance) {
  // Agent fetches pending policy
  app.get("/policy", async (request, reply) => {
    const query = MpPolicyQuerySchema.parse(request.query);
    const device = await app.db.device.findUnique({ where: { name: query.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const assignments = await app.db.policyAssignment.findMany({
      where: { deviceId: device.id, status: "UNKNOWN" },
      include: {
        deployment: {
          include: {
            application: {
              include: {
                deploymentTypes: {
                  include: { content: true }
                }
              }
            }
          }
        }
      }
    });

    // Flatten for the agent
    const policy = assignments.map((a) => {
      const dt = a.deployment.application.deploymentTypes[0]; // Simplified: first DT
      return {
        assignmentId: a.id,
        deploymentId: a.deploymentId,
        deploymentTypeId: dt?.id,
        contentId: dt?.contentId,
        contentName: dt?.content?.name,
        contentSizeBytes: dt?.content?.sizeBytes,
        installCommand: dt?.installCommand,
        requirements: dt?.requirements,
        deadline: a.deployment.deadline,
      };
    });

    return { policy };
  });

  // Agent checks content distribution status and gets simulated download time
  app.get("/content/:contentId", async (request, reply) => {
    const { contentId } = request.params as { contentId: string };
    const query = MpContentQuerySchema.parse(request.query);
    const device = await app.db.device.findUnique({ where: { name: query.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    // Find a DP that has this content
    const dpContent = await app.db.distributionPointContent.findFirst({
      where: { contentId, status: "DISTRIBUTED" },
      include: { content: true }
    });

    if (!dpContent) {
      return reply.status(404).send({ error: "Content not distributed to any DP" });
    }

    // 10 MB/s simulated speed
    const delayMs = Math.max(1000, Math.ceil(dpContent.content.sizeBytes / (10 * 1024 * 1024)) * 1000);

    return { contentId, delayMs, status: "DISTRIBUTED" };
    });


  // Agent reports successful installation
  app.post("/install-complete", async (request, reply) => {
    const body = MpInstallCompleteSchema.parse(request.body);
    const device = await app.db.device.findUnique({ where: { name: body.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const now = app.clock.now();

    await app.db.$transaction([
      app.db.policyAssignment.updateMany({
        where: { deviceId: device.id, deploymentId: body.deploymentId },
        data: { status: "SUCCESS", enforcedAt: now }
      }),
      app.db.installedApp.upsert({
        where: { deviceId_deploymentTypeId: { deviceId: device.id, deploymentTypeId: body.deploymentTypeId } },
        update: {},
        create: {
          deviceId: device.id,
          deploymentTypeId: body.deploymentTypeId,
          applicationId: (await app.db.deploymentType.findUnique({ where: { id: body.deploymentTypeId } }))?.applicationId || "",
          version: "1.0.0" // Simplified
        }
      }),
      app.db.logEntry.create({
        data: {
          deviceId: device.id,
          component: "AppEnforce",
          level: "INFO",
          file: "AppEnforce.log",
          severity: 1,
          message: `Installation completed successfully for deployment ${body.deploymentId}`,
          timestamp: now
        }
      })
    ]);

    return { ok: true };
  });
}