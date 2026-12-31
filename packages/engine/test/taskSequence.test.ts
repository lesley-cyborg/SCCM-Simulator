import { describe, it, expect } from "vitest";
import { evaluateStepCondition, executeStep, runTaskSequence, TaskSequenceStepInput } from "../src/tasksequence/taskSequence.js";

describe("evaluateStepCondition", () => {
  it("returns true if no condition", () => {
    expect(evaluateStepCondition(null, {})).toBe(true);
  });

  it("evaluates equals correctly", () => {
    expect(evaluateStepCondition({ variable: "OSDComputerName", operator: "equals" as const, value: "WIN11" }, { OSDComputerName: "WIN11" })).toBe(true);
    expect(evaluateStepCondition({ variable: "OSDComputerName", operator: "equals" as const, value: "WIN11" }, { OSDComputerName: "WIN10" })).toBe(false);
  });

  it("evaluates exists correctly", () => {
    expect(evaluateStepCondition({ variable: "OSDComputerName", operator: "exists" as const }, { OSDComputerName: "WIN11" })).toBe(true);
    expect(evaluateStepCondition({ variable: "OSDComputerName", operator: "exists" as const }, {})).toBe(false);
  });
});

describe("executeStep", () => {
  it("skips step if condition not met", () => {
    const step = { id: "1", order: 0, stepType: "partition", name: "Partition Disk", continueOnError: false, condition: { variable: "SKIP", operator: "equals" as const, value: "true" } };
    const result = executeStep(step, { variables: {}, currentStep: 0 });
    expect(result.success).toBe(true);
    expect(result.message).toContain("Skipped");
  });

  it("executes partition step", () => {
    const step = { id: "1", order: 0, stepType: "partition", name: "Partition Disk", continueOnError: false, condition: null };
    const result = executeStep(step, { variables: {}, currentStep: 0 });
    expect(result.success).toBe(true);
    expect(result.newVariables?._lastPartition).toBe("C:");
  });

  it("simulates domain join failure", () => {
    const step = { id: "5", order: 4, stepType: "joinDomain", name: "Join Domain", continueOnError: false, condition: null };
    const result = executeStep(step, { variables: { _failDomainJoin: "true" }, currentStep: 0 });
    expect(result.success).toBe(false);
    expect(result.message).toContain("failed");
  });
});

describe("runTaskSequence", () => {
  it("runs all steps in order and succeeds", () => {
    const steps: TaskSequenceStepInput[] = [
      { id: "1", order: 0, stepType: "partition", name: "Partition", continueOnError: false, condition: null },
      { id: "2", order: 1, stepType: "applyOs", name: "Apply OS", continueOnError: false, condition: null },
    ];
    const { status, results } = runTaskSequence(steps, { variables: {}, currentStep: 0 });
    expect(status).toBe("SUCCESS");
    expect(results).toHaveLength(2);
  });

  it("stops on failure if continueOnError is false", () => {
    const steps: TaskSequenceStepInput[] = [
      { id: "1", order: 0, stepType: "partition", name: "Partition", continueOnError: false, condition: null },
      { id: "2", order: 1, stepType: "joinDomain", name: "Join Domain", continueOnError: false, condition: null },
      { id: "3", order: 2, stepType: "installClient", name: "Install Client", continueOnError: false, condition: null },
    ];
    const { status, results } = runTaskSequence(steps, { variables: { _failDomainJoin: "true" }, currentStep: 0 });
    expect(status).toBe("FAILED");
    expect(results).toHaveLength(2); // Partition + failed domain join, client not run
  });

  it("continues on error if continueOnError is true", () => {
    const steps: TaskSequenceStepInput[] = [
      { id: "1", order: 0, stepType: "joinDomain", name: "Join Domain", continueOnError: true, condition: null },
      { id: "2", order: 1, stepType: "installClient", name: "Install Client", continueOnError: false, condition: null },
    ];
    const { status, results } = runTaskSequence(steps, { variables: { _failDomainJoin: "true" }, currentStep: 0 });
    expect(status).toBe("SUCCESS");
    expect(results).toHaveLength(2);
  });
});