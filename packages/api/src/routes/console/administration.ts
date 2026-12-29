import type { FastifyInstance } from "fastify";
import { PaginationQuerySchema } from "@sccm/shared";
import { paginate } from "@sccm/engine";

export async function administrationRoutes(app: FastifyInstance) {
  app.get("/boundaries", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.boundary.findMany({
        skip: window.skip,
        take: window.take,
        orderBy: { id: "asc" },
        include: { groups: { include: { boundaryGroup: true } } },
      }),
      app.db.boundary.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.get("/boundary-groups", async (request) => {
    const query = PaginationQuerySchema.parse(request.query);
    const window = paginate(query);
    const [data, total] = await app.db.$transaction([
      app.db.boundaryGroup.findMany({
        skip: window.skip,
        take: window.take,
        orderBy: { id: "asc" },
        include: {
          members: { include: { boundary: true } },
          siteSystems: { include: { siteSystem: true } },
        },
      }),
      app.db.boundaryGroup.count(),
    ]);
    return { data, total, page: window.page, pageSize: window.pageSize };
  });

  app.get("/client-settings", async () => {
    const data = await app.db.clientSettingProfile.findMany({
      orderBy: { id: "asc" },
      include: { _count: { select: { devices: true } } },
    });
    return { data, total: data.length };
  });
}