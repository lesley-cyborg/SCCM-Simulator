import type { FastifyInstance } from "fastify";
import { PaginationQuerySchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";

export async function deviceRoutes(app: FastifyInstance) {
  app.get("/devices", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.device.findMany({ skip: window.skip, take: window.take, orderBy: { id: "asc" } }),
      app.db.device.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });
}