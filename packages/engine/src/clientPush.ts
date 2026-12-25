import type { ResolvedLocation } from "./boundaries.js";

export interface DeviceForPush {
  name: string;
  resourceId: number | null;
  clientState: string; // 'NO_CLIENT', 'ACTIVE', 'INACTIVE'
}

export enum ClientPushResult {
  SUCCESS = "SUCCESS",
  UNDISCOVERED = "UNDISCOVERED",
  ALREADY_INSTALLED = "ALREADY_INSTALLED",
  NO_BOUNDARY_GROUP = "NO_BOUNDARY_GROUP",
  NO_MANAGEMENT_POINT = "NO_MANAGEMENT_POINT",
}

/**
 * Pure function to evaluate if a device is eligible for client push installation.
 * Fails if the device is undiscovered, already managed, outside all boundaries, or lacks an MP.
 */
export function evaluateClientPush(
  device: DeviceForPush,
  location: ResolvedLocation | null
): { result: ClientPushResult; message: string } {
  if (device.resourceId === null) {
    return { result: ClientPushResult.UNDISCOVERED, message: `Device ${device.name} is undiscovered.` };
  }

  if (device.clientState === "ACTIVE" || device.clientState === "INACTIVE") {
    return { result: ClientPushResult.ALREADY_INSTALLED, message: `Device ${device.name} already has a client.` };
  }

  if (!location) {
    return { result: ClientPushResult.NO_BOUNDARY_GROUP, message: `Device ${device.name} is outside all boundary groups.` };
  }

  const hasMP = location.siteSystems.some((ss) => ss.role === "MP");
  if (!hasMP) {
    return {
      result: ClientPushResult.NO_MANAGEMENT_POINT,
      message: `Boundary group ${location.boundaryGroupName} has no Management Point.`,
    };
  }

  return { result: ClientPushResult.SUCCESS, message: `Client push initiated for ${device.name}.` };
}