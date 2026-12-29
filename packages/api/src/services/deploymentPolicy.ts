import type { PrismaClient } from '@prisma/client';
import { compileDeploymentPolicy } from '@sccm/engine';

export async function compileAndSavePolicy(db: PrismaClient, deploymentId: string) {
  const deployment = await db.deployment.findUnique({
    where: { id: deploymentId },
    include: { 
      application: { include: { deploymentTypes: true } },
      collection: { include: { members: { include: { device: true } } } }
    }
  });

  if (!deployment) throw new Error('Deployment not found');
  
  // Use the first deployment type for now (simplification)
  const dt = deployment.application.deploymentTypes[0];
  if (!dt) return;

  const devices = deployment.collection.members
    .filter((m) => m.device)
    .map((m) => ({ deviceId: m.device!.id, os: m.device!.os }));

  const policy = compileDeploymentPolicy(
    { 
      id: deployment.id, 
      deploymentTypeId: dt.id, 
      requirements: dt.requirements as any 
    },
    devices
  );

  // Upsert policy assignments
  for (const p of policy) {
    await db.policyAssignment.upsert({
      where: { deviceId_deploymentId: { deviceId: p.deviceId, deploymentId: p.deploymentId } },
      update: { status: p.status },
      create: {
        deviceId: p.deviceId,
        deploymentId: p.deploymentId,
        status: p.status,
        assignedAt: new Date()
      }
    });
  }
}