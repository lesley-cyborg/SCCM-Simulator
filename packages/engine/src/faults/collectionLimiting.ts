import type { Fault, FaultFacts } from "./types.js";

export const collectionLimitingFault: Fault = {
  id: "collection-limiting-excludes",
  name: "Limiting collection excludes the device",
  category: "collection",
  difficulty: "medium",
  symptom: "Device NT-WS-020 should be in the 'Finance Workstations' collection but isn't. The query rule matches.",
  description: "The collection's limiting collection excludes the device, so even though the rule matches, the device is filtered out.",
  hints: [
    "Check the collection's limiting collection in its properties.",
    "Look at the device's client state in Assets > Devices.",
    "A limiting collection acts as a filter — members must be in BOTH the rule result and the limiting collection.",
  ],
  verify: (facts: FaultFacts): boolean => {
    const deviceInCollection = (facts.deviceInCollection as boolean) ?? false;
    return deviceInCollection;
  },
};