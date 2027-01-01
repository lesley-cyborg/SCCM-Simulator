import type { Fault } from "./types.js";
import { contentDistributionFault } from "./contentDistribution.js";
import { collectionLimitingFault } from "./collectionLimiting.js";
import { maintenanceWindowFault } from "./maintenanceWIndow.js";
import { firewallDisabledFault } from "./firewallDisabled.js";
import { tsStepFailsFault } from "./tsStepFails.js";
import { agentOfflineFault } from "./agentoffline.js";

export const faultLibrary: Fault[] = [
  contentDistributionFault,
  collectionLimitingFault,
  maintenanceWindowFault,
  firewallDisabledFault,
  tsStepFailsFault,
  agentOfflineFault,
];

export function findFault(id: string): Fault | undefined {
  return faultLibrary.find((f) => f.id === id);
}