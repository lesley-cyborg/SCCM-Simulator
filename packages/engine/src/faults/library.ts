import type { Fault } from "./types.js";
import { contentDistributionFault } from "./contentDistribution.js";
import { collectionLimitingFault } from "./collectionLimiting.js";
import { maintenanceWindowFault } from "./maintenanceWIndow.js";

export const faultLibrary: Fault[] = [
  contentDistributionFault,
  collectionLimitingFault,
  maintenanceWindowFault,
];

export function findFault(id: string): Fault | undefined {
  return faultLibrary.find((f) => f.id === id);
}