import type { FastifyInstance } from "fastify";
import { findBoundaryForIp, evaluateClientPush } from "@sccm/engine";

export async function clientPushRoutes(app: FastifyInstance) {
  app.post("/devices/:id/client-push", async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      if (!id) return reply.status(400).send({ error: "Invalid device ID" });

      // 1. Fetch device (id is a string in your schema)
      const device = await app.db.device.findUnique({ where: { id } });
      if (!device) return reply.status(404).send({ error: "Device not found" });
      if (!device.ipAddress) return reply.status(400).send({ error: "Device has no IP address" });

      // 2. Fetch boundaries with their groups and site systems
      const allBoundaries = await app.db.boundary.findMany({
        include: {
          groups: {
            include: {
              boundaryGroup: {
                include: {
                  siteSystems: {
                    include: { siteSystem: true },
                  },
                },
              },
            },
          },
        },
      });

      // Map Prisma output to Engine input format
      // Using Number() safely converts IDs if they happen to be strings in the DB
      const engineBoundaries = allBoundaries.map((b) => ({
        id: Number(b.id),
        type: b.type,
        valueStart: b.valueStart,
        valueEnd: b.valueEnd,
        groups: b.groups.map((bg) => ({
          boundaryGroup: {
            id: Number(bg.boundaryGroup.id),
            name: bg.boundaryGroup.name,
            siteSystems: bg.boundaryGroup.siteSystems.map((ssa) => ({
              id: Number(ssa.siteSystem.id),
              serverName: ssa.siteSystem.serverName,
              role: ssa.siteSystem.role,
            })),
          },
        })),
      }));

      // 3. Evaluate using pure engine
      const location = findBoundaryForIp(device.ipAddress, engineBoundaries);
      const evaluation = evaluateClientPush(
        { name: device.name, resourceId: device.resourceId, clientState: device.clientState },
        location
      );

      // 4. Apply state change if successful
      if (evaluation.result === "SUCCESS") {
        await app.db.device.update({
          where: { id },
          data: {
            clientState: "ACTIVE",
            lastHeartbeatAt: app.clock.now(),
          },
        });
      }

      return {
        deviceId: device.id,
        deviceName: device.name,
        result: evaluation.result,
        message: evaluation.message,
      };
    } catch (error) {
      console.error("Client push error:", error);
      return reply.status(500).send({ error: String(error) });
    }
  });
}