import { describe, it, expect } from 'vitest';
import { planContentDistribution } from '../src/distribution.js';

describe('planContentDistribution', () => {
  it('calculates delay based on content size', () => {
    const content = { id: 'c-1', sizeBytes: 50 * 1024 * 1024 }; // 50 MB
    const targets = [{ dpId: 1 }];
    const plan = planContentDistribution(content, targets);
    
    // 50 MB / 10 MB/s = 5 seconds = 5000 ms
    expect(plan[0].delayMs).toBe(5000);
  });

  it('enforces a minimum 1 second delay', () => {
    const content = { id: 'c-2', sizeBytes: 1024 }; // 1 KB
    const targets = [{ dpId: 1 }];
    const plan = planContentDistribution(content, targets);
    expect(plan[0].delayMs).toBe(1000);
  });

  it('generates a plan for multiple DPs', () => {
    const content = { id: 'c-3', sizeBytes: 20 * 1024 * 1024 };
    const targets = [{ dpId: 1 }, { dpId: 2 }];
    const plan = planContentDistribution(content, targets);
    expect(plan).toHaveLength(2);
    expect(plan[0].dpId).toBe(1);
    expect(plan[1].dpId).toBe(2);
  });
});