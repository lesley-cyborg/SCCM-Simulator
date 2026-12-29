export interface DiscoveryInput {
  deviceName: string;
  resourceId: number | null;
}

export interface DiscoveryResult {
  discovered: boolean;
  newResourceId: number | null;
}

/**
 * Pure function to evaluate AD System Discovery for a device.
 * Returns the new resourceId if the device was undiscovered.
 */
export function evaluateAdSystemDiscovery(
  device: DiscoveryInput,
  nextResourceId: number
): DiscoveryResult {
  if (device.resourceId !== null) {
    return { discovered: false, newResourceId: null };
  }
  return { discovered: true, newResourceId: nextResourceId };
}