export interface ContentInput {
  id: string;
  sizeBytes: number;
}

export interface DistributionTarget {
  dpId: number;
}

export interface DistributionPlan {
  dpId: number;
  contentId: string;
  delayMs: number;
}

// Simulated transfer rate: 10 MB per second
const DISTRIBUTION_SPEED_BPS = 10 * 1024 * 1024;

/**
 * Pure function to calculate how long content takes to distribute to a DP.
 */
export function planContentDistribution(
  content: ContentInput,
  targets: DistributionTarget[]
): DistributionPlan[] {
  // Minimum 1 second delay, otherwise scale by size
  const seconds = Math.max(1, Math.ceil(content.sizeBytes / DISTRIBUTION_SPEED_BPS));
  const delayMs = seconds * 1000;

  return targets.map((target) => ({
    dpId: target.dpId,
    contentId: content.id,
    delayMs,
  }));
}