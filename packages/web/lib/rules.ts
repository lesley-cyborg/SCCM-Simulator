import type { QueryNode } from "@sccm/shared";

function describeNode(node: QueryNode): string {
  if ("join" in node) return `(${node.conditions.map(describeNode).join(` ${node.join} `)})`;
  return `${node.field} ${node.operator} "${node.value}"`;
}

export function describeRule(rule: { ruleType: string; ruleValue: unknown }): string {
  const value = rule.ruleValue as Record<string, unknown>;
  switch (rule.ruleType) {
    case "QUERY": return `Query: ${describeNode(value as QueryNode)}`;
    case "DIRECT": return `Direct: resource ${value.resourceId}`;
    case "INCLUDE": return `Include: ${value.collectionId}`;
    case "EXCLUDE": return `Exclude: ${value.collectionId}`;
    default: return rule.ruleType;
  }
}