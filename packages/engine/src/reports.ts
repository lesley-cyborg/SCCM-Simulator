export interface ClientHealthSummary {
  total: number;
  active: number;
  inactive: number;
  noClient: number;
}

export interface DeploymentComplianceSummary {
  total: number;
  success: number;
  inProgress: number;
  error: number;
  unknown: number;
}

export interface UpdateComplianceSummary {
  total: number;
  installed: number;
  required: number;
  unknown: number;
  failed: number;
}

export function aggregateClientHealth(devices: { clientState: string }[]): ClientHealthSummary {
  const summary: ClientHealthSummary = { total: devices.length, active: 0, inactive: 0, noClient: 0 };
  for (const d of devices) {
    if (d.clientState === "ACTIVE") summary.active++;
    else if (d.clientState === "INACTIVE") summary.inactive++;
    else summary.noClient++;
  }
  return summary;
}

export function aggregateDeploymentCompliance(assignments: { status: string }[]): DeploymentComplianceSummary {
  const summary: DeploymentComplianceSummary = { total: assignments.length, success: 0, inProgress: 0, error: 0, unknown: 0 };
  for (const a of assignments) {
    if (a.status === "SUCCESS") summary.success++;
    else if (a.status === "IN_PROGRESS") summary.inProgress++;
    else if (a.status === "ERROR") summary.error++;
    else summary.unknown++;
  }
  return summary;
}

export function aggregateUpdateCompliance(states: { state: string }[]): UpdateComplianceSummary {
  const summary: UpdateComplianceSummary = { total: states.length, installed: 0, required: 0, unknown: 0, failed: 0 };
  for (const s of states) {
    if (s.state === "Installed") summary.installed++;
    else if (s.state === "Required") summary.required++;
    else if (s.state === "Failed") summary.failed++;
    else summary.unknown++;
  }
  return summary;
}