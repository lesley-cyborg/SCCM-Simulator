import { z } from "zod";

export const DeviceSchema = z.object({
  id: z.number(),
  name: z.string(),
  os: z.string(),
  ipAddress: z.string().optional(),
  primaryUserId: z.number().optional(),
  resourceId: z.number(),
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
export type Device = z.infer<typeof DeviceSchema>;
export type User = z.infer<typeof UserSchema>;
export type Collection = z.infer<typeof CollectionSchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type CollectionIdParams = z.infer<typeof CollectionIdParamsSchema>;
export type ClientPushResponse = z.infer<typeof ClientPushResponseSchema>;





