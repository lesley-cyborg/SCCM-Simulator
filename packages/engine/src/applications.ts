export interface Requirements {
  os?: string[];
}

export interface DetectionRule {
  type: "file";
  path: string;
}

export interface InstalledAppFact {
  deploymentTypeId: string;
}

/**
 * Pure function: Evaluates if a device meets the deployment requirements.
 */
export function evaluateRequirements(deviceOs: string, requirements: Requirements | null): boolean {
  if (!requirements || !requirements.os) return true;
  return requirements.os.includes(deviceOs);
}

/**
 * Pure function: Checks if the application is already installed based on detection rules.
 * Simplified: We just check if the deploymentTypeId exists in the installed apps list.
 */
export function isAppInstalled(installedApps: InstalledAppFact[], deploymentTypeId: string): boolean {
  return installedApps.some((app) => app.deploymentTypeId === deploymentTypeId);
}