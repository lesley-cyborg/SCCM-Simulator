import type { FastifyInstance } from "fastify";
import { paginate } from "@sccm/engine";
import { PaginationQuerySchema } from "@sccm/shared";

export async function contentRoutes(app: FastifyInstance) {
  app.get("/contents", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.content.findMany({ skip: window.skip, take: window.take, orderBy: { name: "asc" } }),
      app.db.content.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });
}