import type { Fault, FaultFacts } from "./types.js";

export const agentOfflineFault: Fault = {
  id: "agent-offline",
  name: "Agent offline on a device",
  category: "client",
  difficulty: "easy",
  symptom: "Device NT-WS-030 is showing as 'Inactive' in Client Status. Heartbeat discovery has not reported in over 7 days.",
  description: "The device's agent is marked offline. In real SCCM you'd check network connectivity; here, mark the device as online via the console.",
  hints: [
    "Open the device in Assets > Devices.",
    "Look for an 'Agent Offline' flag or similar.",
    "Use the 'Mark Online' action to bring the agent back. The next heartbeat will mark it active.",
  ],
  verify: (facts: FaultFacts): boolean => {
    const agentOffline = (facts.agentOffline as boolean) ?? true;
    const isActive = (facts.clientStateActive as boolean) ?? false;
    return !agentOffline && isActive;
  },
};