import type { FastifyInstance } from "fastify";
import { MpPolicyQuerySchema } from "@sccm/shared";

export async function mpUpdatesRoutes(app: FastifyInstance) {
  // Agent fetches applicable updates and collection maintenance windows
  app.get("/updates/policy", async (request, reply) => {
    const query = MpPolicyQuerySchema.parse(request.query);
    const device = await app.db.device.findUnique({ where: { name: query.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    // Query CollectionMember directly to get the device's collections
    const memberships = await app.db.collectionMember.findMany({
      where: { deviceId: device.id },
      include: { collection: { include: { maintenanceWindows: true } } },
    });

    // Gather all maintenance windows from device's collections
    const windows: { dayOfWeek: number | null; startHour: number; durationMins: number }[] = [];
    for (const membership of memberships) {
      for (const mw of membership.collection.maintenanceWindows) {
        windows.push({ 
          dayOfWeek: mw.dayOfWeek, 
          startHour: mw.startHour, 
          durationMins: mw.durationMins 
        });
      }
    }

    // For P4 demo: all synced updates are considered applicable
    const updates = await app.db.update.findMany({
      where: { synced: true },
      orderBy: { releaseDate: "desc" },
    });

    const policy = updates.map((u) => ({
      id: u.id,
      kbArticleId: u.kbArticleId,
      title: u.title,
      sizeBytes: u.sizeBytes,
      deadline: null, // Simplified: no hard deadline for this demo
    }));

    return { policy, maintenanceWindows: windows };
  });

  // Agent checks current state of a specific update
  app.get("/updates/:id/state", async (request, reply) => {
    const { id } = request.params as { id: string };
    const { name } = request.query as { name: string };
    
    const device = await app.db.device.findUnique({ where: { name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const state = await app.db.deviceUpdateState.findUnique({
      where: { deviceId_updateId: { deviceId: device.id, updateId: id } },
    });

    return { state: state?.state ?? "Unknown" };
  });

  // Agent reports successful installation
  app.post("/updates/install-complete", async (request, reply) => {
    const body = request.body as { name: string; updateId: string };
    const device = await app.db.device.findUnique({ where: { name: body.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const now = app.clock.now();

    await app.db.deviceUpdateState.upsert({
      where: { deviceId_updateId: { deviceId: device.id, updateId: body.updateId } },
      update: { state: "Installed", lastScanAt: now },
      create: { deviceId: device.id, updateId: body.updateId, state: "Installed", lastScanAt: now },
    });

    await app.db.logEntry.create({
      data: {
        deviceId: device.id,
        component: "UpdatesDeployment",
        level: "INFO",
        file: "UpdatesDeployment.log",
        severity: 1,
        message: `Installation completed successfully for update ${body.updateId}`,
        timestamp: now,
      },
    });

    return { ok: true };
  });
}