import type { PrismaClient } from "@prisma/client";
import type { Clock } from "@sccm/shared";

export function startSupSync(db: PrismaClient, clock: Clock) {
  // Run sync every 60 simulated minutes
  clock.every(60 * 60_000, async () => {
    const unsynced = await db.update.count({ where: { synced: false } });
    if (unsynced === 0) return;

    await db.update.updateMany({ where: { synced: false }, data: { synced: true } });
    
    await db.logEntry.create({
      data: {
        component: "SMS_WSUS_SYNC_MANAGER",
        level: "INFO",
        file: "wsyncmgr.log",
        severity: 1,
        message: `Sync completed. ${unsynced} new updates added to catalogue.`,
        timestamp: clock.now(),
      },
    });
    console.log(`[SUP Sync] Synced ${unsynced} updates.`);
  });
  console.log("[SUP Sync] Scheduled every 60 sim minutes");
}