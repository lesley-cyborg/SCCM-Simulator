export interface StepCondition {
  variable: string;
  operator: "equals" | "notEquals" | "exists";
  value?: string;
}

export interface TaskSequenceStepInput {
  id: string;
  order: number;
  stepType: string;
  name: string;
  continueOnError: boolean;
  condition: StepCondition | null;
}

export interface TaskSequenceRunContext {
  variables: Record<string, string>;
  currentStep: number;
}

export interface StepResult {
  stepId: string;
  stepName: string;
  success: boolean;
  message: string;
  newVariables?: Record<string, string>;
}

export function evaluateStepCondition(
  condition: StepCondition | null,
  variables: Record<string, string>
): boolean {
  if (!condition) return true; // No condition = always run

  const actual = variables[condition.variable];

  switch (condition.operator) {
    case "equals":
      return actual === condition.value;
    case "notEquals":
      return actual !== condition.value;
    case "exists":
      return actual !== undefined;
    default:
      return false;
  }
}

export function executeStep(
  step: TaskSequenceStepInput,
  context: TaskSequenceRunContext
): StepResult {
  // Check condition
  if (!evaluateStepCondition(step.condition, context.variables)) {
    return {
      stepId: step.id,
      stepName: step.name,
      success: true,
      message: `Skipped: condition not met`,
    };
  }

  // Simulate step execution (real SCCM would run actual commands)
  const newVariables: Record<string, string> = { ...context.variables };

  switch (step.stepType) {
    case "partition":
      newVariables["_lastPartition"] = "C:";
      return { stepId: step.id, stepName: step.name, success: true, message: "Disk partitioned", newVariables };

    case "applyOs":
      newVariables["_osApplied"] = "true";
      return { stepId: step.id, stepName: step.name, success: true, message: "OS applied", newVariables };

    case "applyDrivers":
      return { stepId: step.id, stepName: step.name, success: true, message: "Drivers applied" };

    case "installApplication":
      return { stepId: step.id, stepName: step.name, success: true, message: "Application installed" };

    case "joinDomain":
      // Simulate domain join failure if variable is set to fail
      if (context.variables["_failDomainJoin"] === "true") {
        return { stepId: step.id, stepName: step.name, success: false, message: "Domain join failed: account lacks rights" };
      }
      newVariables["_domainJoined"] = "true";
      return { stepId: step.id, stepName: step.name, success: true, message: "Joined domain", newVariables };

    case "installClient":
      newVariables["_clientInstalled"] = "true";
      return { stepId: step.id, stepName: step.name, success: true, message: "Client installed", newVariables };

    default:
      return { stepId: step.id, stepName: step.name, success: false, message: `Unknown step type: ${step.stepType}` };
  }
}

export function runTaskSequence(
  steps: TaskSequenceStepInput[],
  context: TaskSequenceRunContext
): { finalContext: TaskSequenceRunContext; results: StepResult[]; status: "SUCCESS" | "FAILED" } {
  const results: StepResult[] = [];
  let currentContext = { ...context };

  // Sort steps by order
  const sortedSteps = [...steps].sort((a, b) => a.order - b.order);

  for (const step of sortedSteps) {
    if (step.order < currentContext.currentStep) continue; // Skip already-completed steps

    const result = executeStep(step, currentContext);
    results.push(result);

    if (result.newVariables) {
      currentContext.variables = { ...currentContext.variables, ...result.newVariables };
    }

    currentContext.currentStep = step.order + 1;

    if (!result.success && !step.continueOnError) {
      return { finalContext: currentContext, results, status: "FAILED" };
    }
  }

  return { finalContext: currentContext, results, status: "SUCCESS" };
}