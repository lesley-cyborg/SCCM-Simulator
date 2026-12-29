export type PolicyStatus = 'UNKNOWN' | 'SUCCESS' | 'ERROR' | 'IN_PROGRESS' | 'NOT_APPLICABLE';

export interface DeploymentPolicyInput {
  id: string;
  deploymentTypeId: string;
  requirements: { os?: string[] } | null;
}

export interface DevicePolicyFacts {
  deviceId: string;
  os: string;
}

export interface CompiledPolicy {
  deviceId: string;
  deploymentId: string;
  deploymentTypeId: string;
  status: PolicyStatus;
}

/**
 * Pure function to determine policy status for each device in a collection.
 * Checks requirements (currently OS only).
 */
export function compileDeploymentPolicy(
  deployment: DeploymentPolicyInput,
  devices: DevicePolicyFacts[]
): CompiledPolicy[] {
  return devices.map((device) => {
    let status: PolicyStatus = 'UNKNOWN';

    if (deployment.requirements?.os) {
      if (!deployment.requirements.os.includes(device.os)) {
        status = 'NOT_APPLICABLE';
      }
    }

    return {
      deviceId: device.deviceId,
      deploymentId: deployment.id,
      deploymentTypeId: deployment.deploymentTypeId,
      status,
    };
  });
}