export const NOVATIDE_DOMAIN = "novatide.local";

export const SIMULATION = {
  POLICY_INTERVAL_SECONDS: 60,
  HEARTBEAT_SECONDS: 30,
} as const;

export type CollectionType = "DEVICE" | "USER";
export type LogLevel = "INFO" | "WARNING" | "ERROR";
export type DeploymentPurpose = "Required" | "Available";
export type PolicyStatus = "pending" | "enforced" | "failed";

export * from "./enums/index.js";
export * from "./schemas/index.js";
export * from "./clock/index.js";
