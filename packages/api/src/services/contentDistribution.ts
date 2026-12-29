import type { PrismaClient } from '@prisma/client';
import type { Clock } from '@sccm/shared';
import { planContentDistribution } from '@sccm/engine';

export async function startContentDistribution(db: PrismaClient, clock: Clock) {
  // Find content that is PENDING distribution
  const pendingContent = await db.content.findMany({
    where: {
      dpContents: { none: { status: 'DISTRIBUTED' } }
    },
    include: { dpContents: true }
  });

  for (const content of pendingContent) {
    // Find all DPs
    const dps = await db.siteSystem.findMany({ where: { role: 'DP' } });
    if (dps.length === 0) continue;

    const plan = planContentDistribution(
      { id: content.id, sizeBytes: content.sizeBytes },
      dps.map((dp) => ({ dpId: dp.id }))
    );

    for (const item of plan) {
      // Create or update the distribution record
      await db.distributionPointContent.upsert({
        where: { contentId_siteSystemId: { contentId: item.contentId, siteSystemId: item.dpId } },
        update: { status: 'DISTRIBUTING', progress: 0 },
        create: { contentId: item.contentId, siteSystemId: item.dpId, status: 'DISTRIBUTING', progress: 0 }
      });

      // Schedule completion
      clock.setTimeout(item.delayMs, async () => {
        await db.distributionPointContent.update({
          where: { contentId_siteSystemId: { contentId: item.contentId, siteSystemId: item.dpId } },
          data: { status: 'DISTRIBUTED', progress: 100 }
        });
        await db.logEntry.create({
          data: {
            component: 'SMS_DISTRIBUTION_MANAGER',
            level: 'INFO',
            file: 'distmgr.log',
            severity: 1,
            message: `Content ${content.name} successfully distributed to DP ${item.dpId}`,
            timestamp: clock.now()
          }
        });
      });
    }
  }
}