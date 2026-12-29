import type { FastifyInstance } from "fastify";
import { MpHeartbeatBodySchema } from "@sccm/shared";

export async function mpHeartbeatRoutes(app: FastifyInstance) {
  app.post("/heartbeat", async (request, reply) => {
    const body = MpHeartbeatBodySchema.parse(request.body);
    const device = await app.db.device.findUnique({ where: { name: body.name }, include: { clientSettings: true } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });
    if (device.clientState === "NO_CLIENT") return reply.status(409).send({ error: "Device has no client" });

    const now = app.clock.now();
    await app.db.device.update({ where: { id: device.id }, data: { lastHeartbeatAt: now, clientState: "ACTIVE" } });
    await app.db.logEntry.create({
    data: { 
        deviceId: device.id, 
        component: "ddm",
        level: "INFO",
        file: "ddm.log", 
        severity: 1, 
        message: `Heartbeat DDR received from ${device.name}`, 
        timestamp: now 
    },
    });
    return { ok: true, nextPollMins: device.clientSettings?.policyPollIntervalMins ?? 60 };
  });
}