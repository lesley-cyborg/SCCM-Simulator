import type { PrismaClient } from "@prisma/client";
import { findBoundaryForIp, type ResolvedLocation } from "@sccm/engine";

export async function resolveDeviceLocation(db: PrismaClient, ipAddress: string): Promise<ResolvedLocation | null> {
  const boundaries = await db.boundary.findMany({
    include: {
      groups: {
        include: { boundaryGroup: { include: { siteSystems: { include: { siteSystem: true } } } } },
      },
    },
  });

  return findBoundaryForIp(
    ipAddress,
    boundaries.map((b) => ({
      id: Number(b.id),
      type: b.type,
      valueStart: b.valueStart,
      valueEnd: b.valueEnd,
      groups: b.groups.map((g) => ({
        boundaryGroup: {
          id: Number(g.boundaryGroup.id),
          name: g.boundaryGroup.name,
          siteSystems: g.boundaryGroup.siteSystems.map((s) => ({
            id: Number(s.siteSystem.id),
            serverName: s.siteSystem.serverName,
            role: s.siteSystem.role,
          })),
        },
      })),
    }))
  );
}