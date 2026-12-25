export interface SiteSystemInfo {
  id: number;
  serverName: string;
  role: string; // 'MP', 'DP', 'SUP'
}

export interface BoundaryGroupInfo {
  id: number;
  name: string;
  siteSystems: SiteSystemInfo[];
}

export interface BoundaryData {
  id: number;
  type: string; // 'IP_RANGE', 'IP_SUBNET', 'AD_SITE'
  valueStart: string;
  valueEnd: string;
  groups: { boundaryGroup: BoundaryGroupInfo }[];
}

export interface ResolvedLocation {
  boundaryId: number;
  boundaryGroupId: number;
  boundaryGroupName: string;
  siteSystems: SiteSystemInfo[];
}

/**
 * Converts an IPv4 address to a 32-bit unsigned integer for easy range math.
 * We use multiplication instead of bitwise shifts to avoid JS 32-bit signed integer overflow on 255.255.255.255.
 */
export function ipToInt(ip: string): number {
  const parts = ip.split(".");
  if (parts.length !== 4) throw new Error(`Invalid IP format: ${ip}`);
  
  let result = 0;
  for (let i = 0; i < 4; i++) {
    const num = parseInt(parts[i], 10);
    if (isNaN(num) || num < 0 || num > 255) throw new Error(`Invalid IP octet: ${parts[i]}`);
    result = result * 256 + num;
  }
  return result;
}

/**
 * Evaluates a list of boundaries and returns the first matching boundary group and its site systems.
 * Returns null if the IP falls outside all boundaries.
 */
export function findBoundaryForIp(ip: string, boundaries: BoundaryData[]): ResolvedLocation | null {
  const ipNum = ipToInt(ip);

  for (const boundary of boundaries) {
    if (boundary.type !== "IP_RANGE") continue;

    const start = ipToInt(boundary.valueStart);
    const end = ipToInt(boundary.valueEnd);

    if (ipNum >= start && ipNum <= end) {
      // Assumption: A boundary belongs to at least one boundary group. 
      // Real SCCM allows multiple, we take the first match for simplicity.
      const group = boundary.groups[0];
      if (!group) continue;

      return {
        boundaryId: boundary.id,
        boundaryGroupId: group.boundaryGroup.id,
        boundaryGroupName: group.boundaryGroup.name,
        siteSystems: group.boundaryGroup.siteSystems,
      };
    }
  }

  return null;
}