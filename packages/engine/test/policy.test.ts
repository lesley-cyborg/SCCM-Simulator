import { describe, it, expect } from 'vitest';
import { compileDeploymentPolicy } from '../src/policy.js';

describe('compileDeploymentPolicy', () => {
  const deployment = {
    id: 'deploy-1',
    deploymentTypeId: 'dt-1',
    requirements: { os: ['Windows 11 24H2'] },
  };

  const devices = [
    { deviceId: 'dev-1', os: 'Windows 11 24H2' },
    { deviceId: 'dev-2', os: 'Windows 10 22H2' },
    { deviceId: 'dev-3', os: 'Windows 11 24H2' },
  ];

  it('assigns UNKNOWN status to devices meeting requirements', () => {
    const result = compileDeploymentPolicy(deployment, devices);
    const dev1 = result.find((r) => r.deviceId === 'dev-1');
    expect(dev1?.status).toBe('UNKNOWN');
  });

  it('assigns NOT_APPLICABLE to devices failing requirements', () => {
    const result = compileDeploymentPolicy(deployment, devices);
    const dev2 = result.find((r) => r.deviceId === 'dev-2');
    expect(dev2?.status).toBe('NOT_APPLICABLE');
  });

  it('handles null requirements gracefully', () => {
    const noReqs = { ...deployment, requirements: null };
    const result = compileDeploymentPolicy(noReqs, devices);
    expect(result.every((r) => r.status === 'UNKNOWN')).toBe(true);
  });
});