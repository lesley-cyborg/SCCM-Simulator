import type { Fault, FaultFacts } from "./types.js";

export const firewallDisabledFault: Fault = {
  id: "firewall-disabled",
  name: "Firewall disabled on a device with no remediation",
  category: "compliance",
  difficulty: "medium",
  symptom: "The 'Workstation Security Baseline' reports NT-WS-042 as non-compliant for 'Windows Firewall Enabled', but remediation is not fixing it.",
  description: "The baseline deployment has remediation disabled. The agent detects the issue but cannot fix it. Enable remediation on the deployment.",
  hints: [
    "Open the baseline deployment properties.",
    "Check if 'Enable remediation' is checked.",
    "Once enabled, the agent will remediate on its next compliance scan cycle.",
  ],
  verify: (facts: FaultFacts): boolean => {
    const firewallEnabled = (facts.firewallEnabled as boolean) ?? false;
    return firewallEnabled;
  },
};