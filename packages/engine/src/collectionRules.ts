import { CollectionRefRuleValueSchema } from "@sccm/shared";
import {
  assertNoLimitingCycle,
  CollectionRuleError,
  type CollectionInput,
  type CollectionRuleInput,
} from "./membership.js";

export function validateLimitingChain(
  limitingCollectionId: string | null,
  collections: CollectionInput[]
): void {
  if (limitingCollectionId === null) return;
  if (!collections.some((c) => c.id === limitingCollectionId)) {
    throw new CollectionRuleError(`Unknown limiting collection ${limitingCollectionId}`);
  }
  assertNoLimitingCycle(limitingCollectionId, collections);
}

/** Checks include/exclude references exist and form no cycle, with `rules` substituted for `collectionId`. */
export function validateRuleReferences(
  collectionId: string,
  rules: CollectionRuleInput[],
  collections: CollectionInput[]
): void {
  const graph = new Map(collections.map((c) => [c.id, c.rules]));
  graph.set(collectionId, rules);

  const visit = (id: string, stack: Set<string>): void => {
    if (stack.has(id)) throw new CollectionRuleError(`Circular collection reference at ${id}`);
    const nodeRules = graph.get(id);
    if (!nodeRules) throw new CollectionRuleError(`Unknown collection ${id}`);
    stack.add(id);
    for (const rule of nodeRules) {
      if (rule.ruleType === "INCLUDE" || rule.ruleType === "EXCLUDE") {
        visit(CollectionRefRuleValueSchema.parse(rule.ruleValue).collectionId, stack);
      }
    }
    stack.delete(id);
  };

  visit(collectionId, new Set());
}