import type { FastifyInstance } from "fastify";
import { MpClientInstallQuerySchema, MpCompleteBodySchema } from "@sccm/shared";
import { resolveDeviceLocation } from "../../services/location.js";

export async function mpClientInstallRoutes(app: FastifyInstance) {
  app.get("/clientinstall", async (request, reply) => {
    const q = MpClientInstallQuerySchema.parse(request.query);
    const device = await app.db.device.findUnique({ where: { name: q.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    const pending = device.clientPushRequestedAt !== null && device.clientState === "NO_CLIENT";
    let managementPoint: string | null = null;
    if (pending && device.ipAddress) {
      const location = await resolveDeviceLocation(app.db, device.ipAddress);
      managementPoint = location?.siteSystems.find((s) => s.role === "MP")?.serverName ?? null;
    }
    return {
      pending,
      managementPoint,
      clientState: device.clientState,
      accessDenied: device.pushAccessDenied,
    };
  });

  app.post("/clientinstall/complete", async (request, reply) => {
    const body = MpCompleteBodySchema.parse(request.body);
    const device = await app.db.device.findUnique({ where: { name: body.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });
    if (device.clientState !== "NO_CLIENT") {
      return reply.status(409).send({ error: "Client already installed on device" });
    }

    const now = app.clock.now();
    await app.db.device.update({
      where: { id: device.id },
      data: { clientState: "ACTIVE", clientInstalledAt: now, lastHeartbeatAt: now, clientPushRequestedAt: null },
    });
    await app.db.logEntry.create({
    data: { 
        deviceId: device.id, 
        component: "ddm",
        level: "INFO",
        file: "ddm.log", 
        severity: 1, 
        message: `DDR processed: client registered for ${device.name}`, 
        timestamp: now 
    },
    });
    return { ok: true };
  });
}