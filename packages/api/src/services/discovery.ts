import type { PrismaClient } from "@prisma/client";
import type { Clock } from "@sccm/shared";
import { evaluateAdSystemDiscovery, evaluateHeartbeatDiscovery } from "@sccm/engine";

const DISCOVERY_INTERVAL_MS = 60 * 60 * 1000; // 1 simulated hour

export function startDiscoveryService(db: PrismaClient, clock: Clock) {
  clock.every(DISCOVERY_INTERVAL_MS, async () => {
    await runAdSystemDiscovery(db, clock);
    await runHeartbeatDiscovery(db, clock);
  });
  console.log("[Discovery] Scheduled every 1 simulated hour");
}

async function runAdSystemDiscovery(db: PrismaClient, clock: Clock) {
  const undiscovered = await db.device.findMany({ where: { resourceId: null } });
  if (undiscovered.length === 0) return;

  const lastDevice = await db.device.findFirst({
    where: { resourceId: { not: null } },
    orderBy: { resourceId: "desc" },
  });
  let nextResourceId = (lastDevice?.resourceId ?? 16777219) + 1;

  for (const device of undiscovered) {
    const result = evaluateAdSystemDiscovery(
      { deviceName: device.name, resourceId: device.resourceId },
      nextResourceId
    );

    if (result.discovered && result.newResourceId !== null) {
      await db.device.update({
        where: { id: device.id },
        data: { resourceId: result.newResourceId },
      });

      await db.logEntry.create({
        data: {
          component: "SMS_AD_SYSTEM_DISCOVERY_AGENT",
          level: "INFO",
          file: "adsysdis.log",
          severity: 1,
          message: `Discovered device ${device.name} with resourceId ${result.newResourceId}`,
          timestamp: clock.now(),
        },
      });

      await db.logEntry.create({
        data: {
          component: "SMS_DATA_DISCOVERY_MANAGER",
          level: "INFO",
          file: "ddm.log",
          severity: 1,
          message: `DDR created for ${device.name}`,
          timestamp: clock.now(),
        },
      });

      nextResourceId++;
    }
  }

  if (undiscovered.length > 0) {
    console.log(`[Discovery] AD System Discovery: discovered ${undiscovered.length} devices`);
  }
}

async function runHeartbeatDiscovery(db: PrismaClient, clock: Clock) {
  const now = clock.now();
  const activeDevices = await db.device.findMany({
    where: { clientState: "ACTIVE" },
  });

  let markedInactive = 0;
  for (const device of activeDevices) {
    const result = evaluateHeartbeatDiscovery(
      { clientState: device.clientState, lastHeartbeatAt: device.lastHeartbeatAt },
      now
    );

    if (result.shouldMarkInactive) {
      await db.device.update({
        where: { id: device.id },
        data: { clientState: "INACTIVE" },
      });
      markedInactive++;
    }
  }

  if (markedInactive > 0) {
    console.log(`[Discovery] Heartbeat Discovery: marked ${markedInactive} devices as INACTIVE`);
  }
}