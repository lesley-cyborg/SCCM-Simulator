import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { MpPolicyQuerySchema } from "@sccm/shared";

const StartRunSchema = z.object({
  deviceId: z.string().min(1),
  taskSequenceId: z.string().min(1),
});

const StepCompleteSchema = z.object({
  runId: z.string().min(1),
  stepId: z.string().min(1),
  stepName: z.string().min(1),
  success: z.boolean(),
  message: z.string(),
  newVariables: z.record(z.string()).optional(),
});

const RunCompleteSchema = z.object({
  runId: z.string().min(1),
  status: z.enum(["SUCCESS", "FAILED"]),
  finalVariables: z.record(z.string()),
});

export async function pxeRoutes(app: FastifyInstance) {
  // Poller fetches pending PXE requests (undiscovered devices in TS-targeted collections)
  app.get("/pxe/pending", async (request, reply) => {
    const query = MpPolicyQuerySchema.parse(request.query);
    
    // Find all task sequence deployments
    const deployments = await app.db.taskSequenceDeployment.findMany({
      include: {
        taskSequence: { include: { bootImage: true, osImage: true, steps: { orderBy: { order: "asc" } } } },
        collection: { include: { members: true } },
      },
    });

    const pending: any[] = [];

    for (const deployment of deployments) {
      // Find undiscovered devices in this collection
      for (const member of deployment.collection.members) {
        if (!member.deviceId) continue;
        const device = await app.db.device.findUnique({ where: { id: member.deviceId } });
        if (!device || device.resourceId !== null) continue; // Already discovered

        // Check if there's already a run for this device+TS
        const existingRun = await app.db.taskSequenceRun.findFirst({
          where: { deviceId: device.id, taskSequenceId: deployment.taskSequenceId },
        });
        if (existingRun) continue;

        pending.push({
          deviceId: device.id,
          deviceName: device.name,
          taskSequenceId: deployment.taskSequence.id,
          taskSequenceName: deployment.taskSequence.name,
          bootImageName: deployment.taskSequence.bootImage.name,
          osImageName: deployment.taskSequence.osImage.name,
          steps: deployment.taskSequence.steps.map((s) => ({
            id: s.id,
            order: s.order,
            stepType: s.stepType,
            name: s.name,
            continueOnError: s.continueOnError,
            condition: s.condition as any,
          })),
          pxePassword: deployment.pxePassword,
        });
      }
    }

    return { pending };
  });

  // Poller starts a TS run
  app.post("/pxe/start", async (request, reply) => {
    const body = StartRunSchema.parse(request.body);
    const now = app.clock.now();

    const run = await app.db.taskSequenceRun.create({
      data: {
        taskSequenceId: body.taskSequenceId,
        deviceId: body.deviceId,
        status: "RUNNING",
        variables: { OSDComputerName: `WIN11-${Date.now().toString().slice(-4)}` } as any,
        currentStep: 0,
        startedAt: now,
      },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: body.deviceId,
        component: "TSManager",
        level: "INFO",
        file: "smsts.log",
        severity: 1,
        message: `Task sequence started. Run ID: ${run.id}`,
        timestamp: now,
      },
    });

    return { runId: run.id, variables: run.variables };
  });

  // Poller reports step completion
  app.post("/pxe/step-complete", async (request, reply) => {
    const body = StepCompleteSchema.parse(request.body);
    const now = app.clock.now();

    const run = await app.db.taskSequenceRun.findUnique({ where: { id: body.runId } });
    if (!run) return reply.status(404).send({ error: "Run not found" });

    const variables = { ...(run.variables as any), ...(body.newVariables || {}) };

    await app.db.taskSequenceRun.update({
      where: { id: body.runId },
      data: {
        variables: variables as any,
        currentStep: (run.currentStep || 0) + 1,
      },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: run.deviceId,
        component: "TSManager",
        level: body.success ? "INFO" : "ERROR",
        file: "smsts.log",
        severity: body.success ? 1 : 3,
        message: `Step "${body.stepName}" (${body.stepId}): ${body.message}`,
        timestamp: now,
      },
    });

    return { ok: true };
  });

  // Poller reports TS completion
  app.post("/pxe/complete", async (request, reply) => {
    const body = RunCompleteSchema.parse(request.body);
    const now = app.clock.now();

    const run = await app.db.taskSequenceRun.update({
      where: { id: body.runId },
      data: {
        status: body.status,
        variables: body.finalVariables as any,
        completedAt: now,
      },
      include: { device: true },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: run.deviceId,
        component: "TSManager",
        level: body.status === "SUCCESS" ? "INFO" : "ERROR",
        file: "smsts.log",
        severity: body.status === "SUCCESS" ? 1 : 3,
        message: `Task sequence completed with status: ${body.status}`,
        timestamp: now,
      },
    });

    // If successful, mark the device as discovered
    if (body.status === "SUCCESS") {
      const nextResourceId = (await app.db.device.count()) + 16777220;
      await app.db.device.update({
        where: { id: run.deviceId },
        data: {
          resourceId: nextResourceId,
          clientState: "ACTIVE",
          clientInstalledAt: now,
        },
      });

      // Create device facts
      await app.db.deviceFacts.upsert({
        where: { deviceId: run.deviceId },
        update: {},
        create: {
          deviceId: run.deviceId,
          firewallEnabled: true,
          bitlockerEnabled: false,
          localAdminsCount: 2,
          lastFactScan: now,
        },
      });

      await app.db.logEntry.create({
        data: {
          deviceId: run.deviceId,
          component: "TSManager",
          level: "INFO",
          file: "smsts.log",
          severity: 1,
          message: `Device marked as discovered. Resource ID: ${nextResourceId}`,
          timestamp: now,
        },
      });
    }

    return { ok: true };
  });
}