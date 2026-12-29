import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { paginate } from "@sccm/engine";
import { PaginationQuerySchema } from "@sccm/shared";

const LogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  deviceId: z.string().optional(),
  file: z.string().optional(),
  search: z.string().optional(),
});

export async function monitoringRoutes(app: FastifyInstance) {
  app.get("/client-status", async () => {
    const now = app.clock.now();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [active, inactive, noClient] = await Promise.all([
      app.db.device.count({
        where: { clientState: "ACTIVE", lastHeartbeatAt: { gte: sevenDaysAgo } },
      }),
      app.db.device.count({
        where: {
          OR: [
            { clientState: "ACTIVE", lastHeartbeatAt: { lt: sevenDaysAgo } },
            { clientState: "ACTIVE", lastHeartbeatAt: null },
            { clientState: "INACTIVE" },
          ],
        },
      }),
      app.db.device.count({ where: { clientState: "NO_CLIENT" } }),
    ]);

    return {
      active,
      inactive,
      noClient,
      total: active + inactive + noClient,
    };
  });

  app.get("/logs", async (request) => {
    const query = LogsQuerySchema.parse(request.query);
    const window = paginate(query);

    const where: any = {};
    if (query.deviceId) where.deviceId = query.deviceId;
    if (query.file) where.file = query.file;
    if (query.search) where.message = { contains: query.search, mode: "insensitive" };

    const [data, total] = await app.db.$transaction([
      app.db.logEntry.findMany({
        where,
        skip: window.skip,
        take: window.take,
        orderBy: { timestamp: "desc" },
        include: { device: { select: { name: true } } },
      }),
      app.db.logEntry.count({ where }),
    ]);

    return { data, total, page: window.page, pageSize: window.pageSize };
  });
}