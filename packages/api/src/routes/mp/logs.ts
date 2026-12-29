import type { FastifyInstance } from "fastify";
import { MpLogsBodySchema } from "@sccm/shared";

export async function mpLogsRoutes(app: FastifyInstance) {
  app.post("/logs", async (request, reply) => {
    const body = MpLogsBodySchema.parse(request.body);
    const device = await app.db.device.findUnique({ where: { name: body.name } });
    if (!device) return reply.status(404).send({ error: "Unknown device" });

    await app.db.logEntry.createMany({
    data: body.entries.map((e) => ({
        deviceId: device.id,
        component: e.file.replace(".log", ""),  // Extract component from filename
        level: e.severity === 1 ? "INFO" : e.severity === 2 ? "WARNING" : "ERROR",
        file: e.file,
        severity: e.severity,
        message: e.message,
        timestamp: new Date(e.at),
    })),
    });
    return { ok: true, written: body.entries.length };
  });
}