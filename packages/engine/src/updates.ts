export interface UpdateFacts {
  id: string;
  classification: string;
  severity: string;
  releaseDate: Date;
  isSuperseded: boolean;
}

export interface ADRDefinition {
  classifications: string[];
  severities: string[];
  maxAgeDays: number;
}

export interface MaintenanceWindowFacts {
  dayOfWeek: number | null; // 0-6, null = daily
  startHour: number;
  durationMins: number;
}

/**
 * Pure function: Evaluates which updates match an ADR.
 */
export function evaluateADR(
  rule: ADRDefinition,
  catalogue: UpdateFacts[],
  now: Date
): string[] {
  const maxAgeMs = rule.maxAgeDays * 24 * 60 * 60 * 1000;
  const cutoff = new Date(now.getTime() - maxAgeMs);

  return catalogue
    .filter((u) => {
      if (u.isSuperseded) return false;
      if (!rule.classifications.includes(u.classification)) return false;
      if (!rule.severities.includes(u.severity)) return false;
      if (u.releaseDate < cutoff) return false;
      return true;
    })
    .map((u) => u.id);
}

/**
 * Pure function: Checks if a given time falls within any maintenance window.
 */
export function isWithinMaintenanceWindow(
  windows: MaintenanceWindowFacts[],
  checkTime: Date
): boolean {
  if (windows.length === 0) return true; // No windows = always allowed

  const checkDay = checkTime.getUTCDay();
  const checkHour = checkTime.getUTCHours();
  const checkMin = checkTime.getUTCMinutes();
  const checkTotalMins = checkHour * 60 + checkMin;

  return windows.some((w) => {
    if (w.dayOfWeek !== null && w.dayOfWeek !== checkDay) return false;
    const startMins = w.startHour * 60;
    const endMins = startMins + w.durationMins;
    return checkTotalMins >= startMins && checkTotalMins < endMins;
  });
}

export interface UpdatePolicyItem {
  id: string;
  kbArticleId: string;
  title: string;
  sizeBytes: number;
  deadline: Date | null;
}

/**
 * Pure function: Decides if an update can be installed right now.
 * Installs are allowed if we are inside a maintenance window, OR if the deadline has passed.
 */
export function canInstallUpdate(
  deadline: Date | null,
  windows: MaintenanceWindowFacts[],
  now: Date
): boolean {
  if (deadline && now >= deadline) return true; // Past deadline, install anytime
  return isWithinMaintenanceWindow(windows, now);
}
