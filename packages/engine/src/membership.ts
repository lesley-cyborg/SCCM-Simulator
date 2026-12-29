import {
  QueryGroupSchema,
  DirectRuleValueSchema,
  CollectionRefRuleValueSchema,
} from "@sccm/shared";
import { evaluateQuery, type DeviceFacts } from "./query.js";

export class CollectionRuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CollectionRuleError";
  }
}

export interface CollectionRuleInput {
  ruleType: "DIRECT" | "QUERY" | "INCLUDE" | "EXCLUDE";
  ruleValue: unknown;
}

export interface CollectionInput {
  id: string;
  name: string;
  type: "DEVICE" | "USER";
  limitingCollectionId: string | null;
  rules: CollectionRuleInput[];
}

export interface DeviceMemberFacts extends DeviceFacts {
  id: string;
  resourceId: number | null;
}

export interface MembershipContext {
  collections: CollectionInput[];
  devices: DeviceMemberFacts[];
  existingMembers: Record<string, string[]>;
}

export function assertNoLimitingCycle(collectionId: string, collections: CollectionInput[]): void {
  const byId = new Map(collections.map((c) => [c.id, c]));
  const seen = new Set<string>();
  let current: string | null = collectionId;

  while (current) {
    if (seen.has(current)) {
      throw new CollectionRuleError(
        `Circular limiting collection chain at "${byId.get(current)?.name ?? current}"`
      );
    }
    seen.add(current);
    current = byId.get(current)?.limitingCollectionId ?? null;
  }
}

export function resolveCollectionMembers(
  collectionId: string,
  ctx: MembershipContext,
  cache: Map<string, Set<string>> = new Map(),
  visiting: Set<string> = new Set()
): Set<string> {
  const cached = cache.get(collectionId);
  if (cached) return cached;
  if (visiting.has(collectionId)) {
    throw new CollectionRuleError(`Circular collection reference at ${collectionId}`);
  }

  const target = ctx.collections.find((c) => c.id === collectionId);
  if (!target) throw new CollectionRuleError(`Unknown collection ${collectionId}`);
  assertNoLimitingCycle(collectionId, ctx.collections);

  visiting.add(collectionId);

  // Rule-less collections keep their existing direct membership
  if (target.rules.length === 0) {
    const existing = new Set(ctx.existingMembers[target.id] ?? []);
    visiting.delete(collectionId);
    cache.set(collectionId, existing);
    return existing;
  }

  const universe = target.limitingCollectionId
    ? new Set(resolveCollectionMembers(target.limitingCollectionId, ctx, cache, visiting))
    : new Set(ctx.devices.map((d) => d.id));

  const byResourceId = new Map(
    ctx.devices.filter((d) => d.resourceId !== null).map((d) => [d.resourceId as number, d])
  );
  const members = new Set<string>();
  const excluded = new Set<string>();

  for (const rule of target.rules) {
    switch (rule.ruleType) {
      case "DIRECT": {
        const { resourceId } = DirectRuleValueSchema.parse(rule.ruleValue);
        const device = byResourceId.get(resourceId);
        if (device && universe.has(device.id)) members.add(device.id);
        break;
      }
      case "QUERY": {
        const query = QueryGroupSchema.parse(rule.ruleValue);
        for (const device of ctx.devices) {
          if (universe.has(device.id) && evaluateQuery(query, device)) members.add(device.id);
        }
        break;
      }
      case "INCLUDE": {
        const { collectionId: ref } = CollectionRefRuleValueSchema.parse(rule.ruleValue);
        for (const id of resolveCollectionMembers(ref, ctx, cache, visiting)) {
          if (universe.has(id)) members.add(id);
        }
        break;
      }
      case "EXCLUDE": {
        const { collectionId: ref } = CollectionRefRuleValueSchema.parse(rule.ruleValue);
        for (const id of resolveCollectionMembers(ref, ctx, cache, visiting)) excluded.add(id);
        break;
      }
    }
  }

  for (const id of excluded) members.delete(id);

  visiting.delete(collectionId);
  cache.set(collectionId, members);
  return members;
}