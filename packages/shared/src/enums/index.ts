export const NOVATIDE_DOMAIN = "novatide.local";

export enum CollectionType {
  DEVICE = "DEVICE",
  USER = "USER",
}

export enum LogLevel {
  INFO = "INFO",
  WARNING = "WARNING",
  ERROR = "ERROR",
}

export enum DeploymentPurpose {
  REQUIRED = "Required",
  AVAILABLE = "Available",
}

export enum PolicyStatus {
  PENDING = "pending",
  ENFORCED = "enforced",
  FAILED = "failed",
}

export enum ClientState {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  NO_CLIENT = "NO_CLIENT",
}