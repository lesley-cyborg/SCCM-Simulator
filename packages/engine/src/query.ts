import type { QueryCondition, QueryGroup, QueryNode } from "@sccm/shared";
import { ipToInt } from "./boundaries.js";

export interface DeviceFacts {
  name: string;
  os: string;
  ipAddress: string | null;
  clientState: string;
  department: string | null;
}

function fieldValue(device: DeviceFacts, field: QueryCondition["field"]): string | null {
  switch (field) {
    case "os": return device.os;
    case "name": return device.name;
    case "ipAddress": return device.ipAddress;
    case "clientState": return device.clientState;
    case "department": return device.department;
    default: return null;
  }
}

export function inSubnet(ip: string, cidr: string): boolean {
  const [network, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  if (!Number.isInteger(bits) || bits < 0 || bits > 32) throw new Error(`Invalid CIDR: ${cidr}`);
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return (ipToInt(ip) & mask) === (ipToInt(network) & mask);
}

function matchCondition(device: DeviceFacts, c: QueryCondition): boolean {
  const actual = fieldValue(device, c.field);
  if (c.operator === "inSubnet") return actual ? inSubnet(actual, c.value) : false;
  if (actual === null) return c.operator === "notEquals";
  switch (c.operator) {
    case "equals": return actual === c.value;
    case "notEquals": return actual !== c.value;
    case "contains": return actual.includes(c.value);
    case "startsWith": return actual.startsWith(c.value);
    case "endsWith": return actual.endsWith(c.value);
    default: throw new Error(`Unsupported operator: ${c.operator}`);
  }
}

function isGroup(node: QueryNode): node is QueryGroup {
  return (node as QueryGroup).join !== undefined;
}

export function evaluateQuery(rule: QueryGroup, device: DeviceFacts): boolean {
  if (rule.conditions.length === 0) return rule.join === "AND";
  const results = rule.conditions.map((n) => (isGroup(n) ? evaluateQuery(n, device) : matchCondition(device, n)));
  return rule.join === "AND" ? results.every(Boolean) : results.some(Boolean);
}