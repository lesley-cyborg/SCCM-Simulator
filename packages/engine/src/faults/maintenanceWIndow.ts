import type { Fault, FaultFacts } from "./types.js";

export const maintenanceWindowFault: Fault = {
  id: "no-maintenance-window",
  name: "No maintenance window for the target collection",
  category: "update",
  difficulty: "medium",
  symptom: "Required updates on NT-WS-025 are not installing. UpdatesDeployment.log shows 'deferred: outside maintenance window'.",
  description: "The target collection has no maintenance window, so the agent defers installation indefinitely.",
  hints: [
    "Check UpdatesDeployment.log on the device for deferral messages.",
    "Look at the target collection's maintenance windows.",
    "Add a maintenance window to the collection to allow installations.",
  ],
  verify: (facts: FaultFacts): boolean => {
    const hasWindow = (facts.hasMaintenanceWindow as boolean) ?? false;
    const installed = (facts.updatesInstalled as boolean) ?? false;
    return hasWindow || installed;
  },
};