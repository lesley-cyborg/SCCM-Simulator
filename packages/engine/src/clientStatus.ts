import type { Clock } from "@sccm/shared";

export type ClientStatus = "ACTIVE" | "INACTIVE" | "NO_CLIENT";

export interface DeviceForStatus {
  clientState: string;
  lastHeartbeatAt: Date | null;
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Pure function to compute client status from device state and current time.
 * ACTIVE if heartbeat within 7 days, INACTIVE if older, NO_CLIENT if never installed.
 */
export function computeClientStatus(device: DeviceForStatus, now: Date): ClientStatus {
  if (device.clientState === "NO_CLIENT") return "NO_CLIENT";
  if (!device.lastHeartbeatAt) return "INACTIVE";
  
  const age = now.getTime() - device.lastHeartbeatAt.getTime();
  return age <= SEVEN_DAYS_MS ? "ACTIVE" : "INACTIVE";
}

/**
 * Pure function to evaluate heartbeat discovery: should a device be marked inactive?
 */
export function evaluateHeartbeatDiscovery(
  device: DeviceForStatus,
  now: Date
): { shouldMarkInactive: boolean } {
  if (device.clientState !== "ACTIVE") return { shouldMarkInactive: false };
  if (!device.lastHeartbeatAt) return { shouldMarkInactive: true };
  
  const age = now.getTime() - device.lastHeartbeatAt.getTime();
  return { shouldMarkInactive: age > SEVEN_DAYS_MS };
}