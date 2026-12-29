import { z } from "zod";

export const DeviceSchema = z.object({
  id: z.number(),
  name: z.string(),
  os: z.string(),
  ipAddress: z.string().optional(),
  primaryUserId: z.number().optional(),
  resourceId: z.number().optional().nullable(),
  
  // P1 additions
  clientState: z.enum(["ACTIVE", "INACTIVE", "NO_CLIENT"]).default("NO_CLIENT"),
  clientSettingsId: z.number().optional().nullable(),
  lastHeartbeatAt: z.string().datetime().optional().nullable(),
  clientPushRequestedAt: z.string().datetime().optional().nullable(),
  clientInstalledAt: z.string().datetime().optional().nullable(),
});

export const UserSchema = z.object({
  id: z.number(),
  username: z.string(),
  fullName: z.string(),
  department: z.string(),
});

export const CollectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["DEVICE", "USER"]),
});

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export const CollectionIdParamsSchema = z.object({
  id: z.string().min(1),
});

export const ClientPushResponseSchema = z.object({
  deviceId: z.union([z.string(), z.number()]), // Updated to allow string IDs
  deviceName: z.string(),
  result: z.enum([
    "SUCCESS",
    "UNDISCOVERED",
    "ALREADY_INSTALLED",
    "NO_BOUNDARY_GROUP",
    "NO_MANAGEMENT_POINT",
  ]),
  message: z.string(),
});

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export const MpClientInstallQuerySchema = z.object({ name: z.string().min(1) });
export const MpCompleteBodySchema = z.object({ name: z.string().min(1) });
export const MpHeartbeatBodySchema = z.object({ name: z.string().min(1) });
export const MpLogsBodySchema = z.object({
  name: z.string().min(1),
  entries: z
    .array(
      z.object({
        file: z.string().min(1),
        severity: z.number().int().min(1).max(3),
        message: z.string().min(1),
        at: z.string().datetime(),
      })
    )
    .min(1),
});

export const QueryConditionSchema = z.object({
  field: z.enum(["os", "name", "ipAddress", "clientState", "department"]),
  operator: z.enum(["equals", "notEquals", "contains", "startsWith", "endsWith", "inSubnet"]),
  value: z.string(),
});

export interface QueryGroup {
  join: "AND" | "OR";
  conditions: QueryNode[];
}
export const QueryGroupSchema: z.ZodType<QueryGroup> = z.lazy(() =>
  z.object({
    join: z.enum(["AND", "OR"]),
    conditions: z.array(z.union([QueryConditionSchema, QueryGroupSchema])),
  })
);

export const DirectRuleValueSchema = z.object({ resourceId: z.number().int() });
export const CollectionRefRuleValueSchema = z.object({ collectionId: z.string().min(1) });

export const CollectionRuleInputSchema = z.discriminatedUnion("ruleType", [
  z.object({ ruleType: z.literal("QUERY"), ruleValue: QueryGroupSchema }),
  z.object({ ruleType: z.literal("DIRECT"), ruleValue: DirectRuleValueSchema }),
  z.object({ ruleType: z.literal("INCLUDE"), ruleValue: CollectionRefRuleValueSchema }),
  z.object({ ruleType: z.literal("EXCLUDE"), ruleValue: CollectionRefRuleValueSchema }),
]);

export const CreateCollectionSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(["DEVICE", "USER"]),
  limitingCollectionId: z.string().min(1).nullable().optional(),
  rules: z.array(CollectionRuleInputSchema).default([]),
  fullEvalIntervalMins: z.number().int().min(1).default(1440),
  incrementalEvalIntervalMins: z.number().int().min(1).default(5),
});

export const UpdateCollectionRulesSchema = z.object({
  rules: z.array(CollectionRuleInputSchema),
});

export const MpPolicyQuerySchema = z.object({ name: z.string().min(1) });
export const MpContentQuerySchema = z.object({ name: z.string().min(1) });
export const MpInstallCompleteSchema = z.object({ 
  name: z.string().min(1), 
  deploymentId: z.string().min(1),
  deploymentTypeId: z.string().min(1)
});

// P3 Application & Deployment Schemas
export const CreateApplicationSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const CreateDeploymentTypeSchema = z.object({
  applicationId: z.string().min(1),
  name: z.string().min(1),
  installCommand: z.string().min(1),
  uninstallCommand: z.string().optional(),
  detectionRule: z.object({ type: z.literal("file"), path: z.string().min(1) }),
  requirements: z.object({ os: z.array(z.string()).optional() }).optional(),
  contentId: z.string().min(1),
});

export const CreateDeploymentSchema = z.object({
  name: z.string().min(1),
  applicationId: z.string().min(1),
  collectionId: z.string().min(1),
  purpose: z.enum(["AVAILABLE", "REQUIRED"]),
  userNotification: z.enum(["DISPLAY_ALL", "DISPLAY_SOFTWARE_CENTER_ONLY", "HIDE_ALL"]).default("DISPLAY_SOFTWARE_CENTER_ONLY"),
  deadline: z.string().datetime().optional(),
});

export type Device = z.infer<typeof DeviceSchema>;
export type User = z.infer<typeof UserSchema>;
export type Collection = z.infer<typeof CollectionSchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type CollectionIdParams = z.infer<typeof CollectionIdParamsSchema>;
export type ClientPushResponse = z.infer<typeof ClientPushResponseSchema>;
export type QueryCondition = z.infer<typeof QueryConditionSchema>;
export type QueryNode = QueryCondition | QueryGroup;
export type CollectionRuleInput = z.infer<typeof CollectionRuleInputSchema>;




