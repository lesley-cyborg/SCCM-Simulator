import type { PrismaClient } from "@prisma/client";
import type { Clock } from "@sccm/shared";
import { resolveCollectionMembers, CollectionRuleError, type MembershipContext } from "@sccm/engine";

type EvalMode = "FULL" | "INCREMENTAL" | "MANUAL";

export async function loadContext(db: PrismaClient): Promise<MembershipContext> {
  const [collections, devices, members] = await Promise.all([
    db.collection.findMany({ include: { rules: true } }),
    db.device.findMany({ include: { primaryUser: true } }),
    db.collectionMember.findMany({ where: { deviceId: { not: null } } }),
  ]);

  const existingMembers: Record<string, string[]> = {};
  for (const m of members) {
    (existingMembers[m.collectionId] ??= []).push(m.deviceId as string);
  }

  return {
    collections: collections.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      limitingCollectionId: c.limitingCollectionId,
      rules: c.rules.map((r) => ({ ruleType: r.ruleType, ruleValue: r.ruleValue })),
    })),
    devices: devices.map((d) => ({
      id: d.id,
      resourceId: d.resourceId,
      name: d.name,
      os: d.os,
      ipAddress: d.ipAddress,
      clientState: d.clientState,
      department: d.primaryUser?.department ?? null,
    })),
    existingMembers,
  };
}

async function writeColleval(db: PrismaClient, clock: Clock, severity: 1 | 3, message: string) {
  await db.logEntry.create({
    data: {
      component: "SMS_COLLECTION_EVALUATOR",
      level: severity === 3 ? "ERROR" : "INFO",
      file: "colleval.log",
      severity,
      message,
      timestamp: clock.now(),
    },
  });
}

export async function evaluateCollection(
  db: PrismaClient,
  clock: Clock,
  collectionId: string,
  mode: EvalMode = "MANUAL"
) {
  const ctx = await loadContext(db);
  const target = ctx.collections.find((c) => c.id === collectionId);
  if (!target) throw new CollectionRuleError(`Unknown collection ${collectionId}`);
  if (target.type !== "DEVICE") throw new CollectionRuleError("Only device collections are evaluated in P2");

  let resolved: Set<string>;
  try {
    resolved = resolveCollectionMembers(collectionId, ctx);
  } catch (err) {
    await writeColleval(db, clock, 3, `Evaluation failed for "${target.name}": ${(err as Error).message}`);
    throw err;
  }

  const existing = new Set(ctx.existingMembers[collectionId] ?? []);
  const toAdd = [...resolved].filter((id) => !existing.has(id));
  const toRemove = [...existing].filter((id) => !resolved.has(id));

  if (toAdd.length) {
    await db.collectionMember.createMany({
      data: toAdd.map((deviceId) => ({ collectionId, deviceId })),
      skipDuplicates: true,
    });
  }
  if (toRemove.length) {
    await db.collectionMember.deleteMany({ where: { collectionId, deviceId: { in: toRemove } } });
  }

  await db.collection.update({ where: { id: collectionId }, data: { lastEvaluated: clock.now() } });

  if (toAdd.length || toRemove.length) {
    await writeColleval(
      db, clock, 1,
      `Collection "${target.name}" ${mode} evaluation: +${toAdd.length} -${toRemove.length}, now ${resolved.size} members`
    );
  }

  return { added: toAdd.length, removed: toRemove.length, total: resolved.size };
}

export function startCollectionEvaluationService(db: PrismaClient, clock: Clock) {
  const runAll = async (mode: EvalMode) => {
    const collections = await db.collection.findMany({ where: { type: "DEVICE" }, orderBy: { id: "asc" } });
    for (const c of collections) {
      try {
        await evaluateCollection(db, clock, c.id, mode);
      } catch {
        // already recorded in colleval.log
      }
    }
  };

  clock.every(5 * 60_000, () => runAll("INCREMENTAL"));      // 5 sim minutes
  clock.every(1440 * 60_000, () => runAll("FULL"));         // daily full evaluation
  console.log("[Colleval] Scheduled: incremental every 5 sim mins, full every 1440 sim mins");
}