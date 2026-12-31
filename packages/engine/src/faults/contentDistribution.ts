import type { Fault, FaultFacts } from "./types.js";

export const contentDistributionFault: Fault = {
  id: "content-not-distributed",
  name: "Content not distributed to any DP",
  category: "application",
  difficulty: "easy",
  symptom: "Application deployment is stuck. Devices report 'Content not found on any DP' in LocationServices.log.",
  description: "The deployment's content has not been distributed to any distribution point. Clients cannot download what isn't there.",
  hints: [
    "Check the deployment's content status in the console.",
    "Look at distmgr.log for distribution errors.",
    "Content must be DISTRIBUTED on at least one DP before clients can install.",
  ],
  verify: (facts: FaultFacts): boolean => {
    const distributedCount = (facts.distributedCount as number) ?? 0;
    return distributedCount > 0;
  },
};