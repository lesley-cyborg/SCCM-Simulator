import type { PrismaClient } from "@prisma/client";
import type { Clock } from "@sccm/shared";
import { findFault } from "@sccm/engine";

export interface ApplyFaultResult {
  ticketSubject: string;
  ticketDescription: string;
  priority: string;
}

export async function applyFaultToSite(
  faultId: string,
  db: PrismaClient,
  clock: Clock
): Promise<ApplyFaultResult> {
  const fault = findFault(faultId);
  if (!fault) throw new Error(`Unknown fault: ${faultId}`);

  switch (faultId) {
    case "content-not-distributed": {
      // Create a new app + deployment with undistributed content
      const app = await db.application.create({
        data: { name: `P7 Scenario App ${Date.now()}` },
      });
      const content = await db.content.create({
        data: { name: `P7 Scenario Content ${Date.now()}`, version: "1.0", sizeBytes: 1_000_000 },
      });
      const dt = await db.deploymentType.create({
        data: {
          applicationId: app.id,
          name: "Install Scenario App",
          installCommand: "scenario.exe /S",
          detectionRule: { type: "file", path: "C:\\scenario.exe" },
          contentId: content.id,
        },
      });
      const allSystems = await db.collection.findUnique({ where: { name: "All Systems" } });
      if (!allSystems) throw new Error("All Systems collection missing");
      await db.deployment.create({
        data: {
          name: `P7 Scenario Deployment ${Date.now()}`,
          applicationId: app.id,
          collectionId: allSystems.id,
          purpose: "REQUIRED",
        },
      });
      // Note: we deliberately do NOT create a DistributionPointContent record
      return {
        ticketSubject: "Application deployment stuck — content not found",
        ticketDescription: `A new application "${app.name}" was deployed to All Systems but devices cannot install it. Check the deployment's content status.`,
        priority: "high",
      };
    }

    case "collection-limiting-excludes": {
      // Create a collection with a query rule matching a device, but limit to "All Desktop and Server Clients"
      // Pick a device with NO_CLIENT state so it's excluded by the limiting collection
      const noClientDevice = await db.device.findFirst({ where: { clientState: "NO_CLIENT" } });
      if (!noClientDevice) throw new Error("No NO_CLIENT device available for scenario");
      const allDesktop = await db.collection.findUnique({ where: { name: "All Desktop and Server Clients" } });
      if (!allDesktop) throw new Error("All Desktop and Server Clients collection missing");
      await db.collection.create({
        data: {
          name: "P7 Finance Workstations",
          type: "DEVICE",
          limitingCollectionId: allDesktop.id,
          rules: {
            create: [{
              ruleType: "QUERY",
              ruleValue: {
                join: "AND",
                conditions: [{ field: "name", operator: "equals", value: noClientDevice.name }],
              },
            }],
          },
        },
      });
      return {
        ticketSubject: `Device ${noClientDevice.name} missing from 'P7 Finance Workstations'`,
        ticketDescription: `The collection has a query rule that should match ${noClientDevice.name}, but the device is not appearing as a member. Investigate why.`,
        priority: "medium",
      };
    }

    case "no-maintenance-window": {
      // Create a collection for a specific device, deploy updates to it, but don't add a maintenance window
      const device = await db.device.findFirst({ where: { name: "NT-WS-025" } });
      if (!device) throw new Error("NT-WS-025 not found");
      const collection = await db.collection.create({
        data: { name: "P7 Update Pilot", type: "DEVICE" },
      });
      await db.collectionMember.create({
        data: { collectionId: collection.id, deviceId: device.id },
      });
      // Force the device to have required updates by creating a DeviceUpdateState with Required status
      const updates = await db.update.findMany({ where: { synced: true }, take: 2 });
      for (const u of updates) {
        await db.deviceUpdateState.upsert({
          where: { deviceId_updateId: { deviceId: device.id, updateId: u.id } },
          update: { state: "Required" },
          create: { deviceId: device.id, updateId: u.id, state: "Required", lastScanAt: clock.now() },
        });
      }
      return {
        ticketSubject: `Required updates on ${device.name} not installing`,
        ticketDescription: `Updates are marked Required on ${device.name} but the agent reports 'deferred: outside maintenance window'. The target collection has no maintenance window configured.`,
        priority: "high",
      };
    }

    default:
      throw new Error(`Apply logic not implemented for fault: ${faultId}`);
  }
}

export async function gatherFaultFacts(
  faultId: string,
  db: PrismaClient
): Promise<Record<string, unknown>> {
  switch (faultId) {
    case "content-not-distributed": {
      const distributedCount = await db.distributionPointContent.count({
        where: { status: "DISTRIBUTED" },
      });
      return { distributedCount };
    }
    case "collection-limiting-excludes": {
      const collection = await db.collection.findUnique({ where: { name: "P7 Finance Workstations" } });
      if (!collection) return { deviceInCollection: false };
      const memberCount = await db.collectionMember.count({ where: { collectionId: collection.id } });
      return { deviceInCollection: memberCount > 0 };
    }
    case "no-maintenance-window": {
      const collection = await db.collection.findUnique({ where: { name: "P7 Update Pilot" } });
      if (!collection) return { hasMaintenanceWindow: false, updatesInstalled: false };
      const windowCount = await db.maintenanceWindow.count({ where: { collectionId: collection.id } });
      // Find devices in this collection
      const members = await db.collectionMember.findMany({
        where: { collectionId: collection.id },
        select: { deviceId: true },
      });
      const deviceIds = members.map((m) => m.deviceId).filter((id): id is string => id !== null);
      const installedCount = await db.deviceUpdateState.count({
        where: { deviceId: { in: deviceIds }, state: "Installed" },
      });
      return { hasMaintenanceWindow: windowCount > 0, updatesInstalled: installedCount > 0 };
    }
        case "firewall-disabled": {
      const device = await db.device.findFirst({ where: { name: "NT-WS-042" } });
      if (!device) return { firewallEnabled: false };
      const facts = await db.deviceFacts.findUnique({ where: { deviceId: device.id } });
      return { firewallEnabled: facts?.firewallEnabled ?? false };
    }
    case "ts-step-fails": {
      // Find the most recent failed TS run
      const run = await db.taskSequenceRun.findFirst({
        where: { status: "FAILED" },
        orderBy: { startedAt: "desc" },
      });
      return { tsRunSucceeded: run?.status === "SUCCESS" };
    }
    case "agent-offline": {
      const device = await db.device.findFirst({ where: { name: "NT-WS-030" } });
      if (!device) return { agentOffline: true, clientStateActive: false };
      return { agentOffline: device.agentOffline, clientStateActive: device.clientState === "ACTIVE" };
    }
    default:
      return {};
  }
}