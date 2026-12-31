export interface ConfigRuleInput {
  id: string;
  configItemId: string;
  factField: string;
  operator: string;
  expectedValue: unknown;
}

export interface DeviceFactsInput {
  firewallEnabled: boolean;
  bitlockerEnabled: boolean;
  localAdminsCount: number;
}

export interface ComplianceResult {
  configItemId: string;
  isCompliant: boolean;
  actualValue: unknown;
  canRemediate: boolean;
}

export function evaluateConfigRule(
  rule: ConfigRuleInput,
  facts: DeviceFactsInput
): ComplianceResult {
  const actualValue = (facts as any)[rule.factField];
  let isCompliant = false;

  switch (rule.operator) {
    case "equals":
      isCompliant = actualValue === rule.expectedValue;
      break;
    case "lessThan":
      isCompliant = typeof actualValue === "number" && actualValue < (rule.expectedValue as number);
      break;
    case "greaterThan":
      isCompliant = typeof actualValue === "number" && actualValue > (rule.expectedValue as number);
      break;
  }

  return {
    configItemId: rule.configItemId,
    isCompliant,
    actualValue,
    canRemediate: actualValue !== undefined, // Simplified: assume all can be remediated if fact exists
  };
}