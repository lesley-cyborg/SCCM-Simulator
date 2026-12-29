export const LOG_SEVERITY = { INFO: 1, WARNING: 2, ERROR: 3 } as const;

export interface InstallStep {
  file: string;
  severity: number;
  message: string;
  delayMs: number;
}

export function buildClientInstallPlan(managementPoint: string): InstallStep[] {
  if (!managementPoint) {
    throw new Error("managementPoint is required to build an install plan");
  }
  return [
    { file: "ccmsetup.log", severity: LOG_SEVERITY.INFO, message: `Launching ccmsetup with MP=https://${managementPoint}`, delayMs: 0 },
    { file: "ccmsetup.log", severity: LOG_SEVERITY.INFO, message: "Downloading client prerequisites", delayMs: 30_000 },
    { file: "ClientLocation.log", severity: LOG_SEVERITY.INFO, message: `Retrieving management point for site from ${managementPoint}`, delayMs: 20_000 },
    { file: "ClientLocation.log", severity: LOG_SEVERITY.INFO, message: "Successfully assigned management point", delayMs: 15_000 },
    { file: "ccmsetup.log", severity: LOG_SEVERITY.INFO, message: "Client installation completed with exit code 0", delayMs: 60_000 },
  ];
}

export function totalInstallDelayMs(plan: InstallStep[]): number {
  return plan.reduce((sum, step) => sum + step.delayMs, 0);
}