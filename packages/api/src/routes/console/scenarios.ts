import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findFault } from "@sccm/engine";
import { applyFaultToSite, gatherFaultFacts } from "../../services/faults.js";

const StartScenarioSchema = z.object({
  scenarioId: z.string().min(1),
});

const RequestHintSchema = z.object({
  runId: z.string().min(1),
});

const VerifyScenarioSchema = z.object({
  runId: z.string().min(1),
});

export async function scenarioRoutes(app: FastifyInstance) {
  app.get("/scenarios", async () => {
    const data = await app.db.scenario.findMany({
      where: { enabled: true },
      orderBy: { name: "asc" },
    });
    return { data };
  });

  app.get("/scenarios/runs/active", async () => {
    const runs = await app.db.scenarioRun.findMany({
      where: { status: "ACTIVE" },
      include: { scenario: true, ticket: true },
      orderBy: { startedAt: "desc" },
    });
    return { runs };
  });

  app.get("/scenarios/runs/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const run = await app.db.scenarioRun.findUnique({
      where: { id },
      include: { scenario: true, ticket: true, hintUsages: { orderBy: { usedAt: "asc" } } },
    });
    if (!run) return reply.status(404).send({ error: "Run not found" });
    return run;
  });

  app.post("/scenarios/start", async (request, reply) => {
    const body = StartScenarioSchema.parse(request.body);
    const scenario = await app.db.scenario.findUnique({ where: { id: body.scenarioId } });
    if (!scenario) return reply.status(404).send({ error: "Scenario not found" });

    const fault = findFault(scenario.faultId);
    if (!fault) return reply.status(500).send({ error: `Fault ${scenario.faultId} not in library` });

    // End any existing active runs
    await app.db.scenarioRun.updateMany({
      where: { status: "ACTIVE" },
      data: { status: "ABANDONED", completedAt: app.clock.now() },
    });

    const applyResult = await applyFaultToSite(scenario.faultId, app.db, app.clock);
    const now = app.clock.now();

    const run = await app.db.scenarioRun.create({
      data: {
        scenarioId: scenario.id,
        startedAt: now,
        status: "ACTIVE",
        score: 100,
        ticket: {
          create: {
            subject: applyResult.ticketSubject,
            description: applyResult.ticketDescription,
            priority: applyResult.priority,
            status: "open",
            createdAt: now,
          },
        },
      },
      include: { ticket: true, scenario: true },
    });

    await app.db.auditLog.create({
      data: {
        action: "scenario.start",
        target: run.id,
        details: { scenarioId: scenario.id, faultId: scenario.faultId },
        timestamp: now,
      },
    });

    return run;
  });

  app.get("/scenarios/runs/:id/next-hint", async (request, reply) => {
    const { id } = request.params as { id: string };
    const run = await app.db.scenarioRun.findUnique({
      where: { id },
      include: { scenario: true, hintUsages: true },
    });
    if (!run) return reply.status(404).send({ error: "Run not found" });
    if (run.status !== "ACTIVE") return reply.status(400).send({ error: "Run is not active" });

    const fault = findFault(run.scenario.faultId);
    if (!fault) return reply.status(500).send({ error: "Fault not in library" });

    const nextIndex = run.hintUsages.length;
    if (nextIndex >= fault.hints.length) {
      return { hint: null, exhausted: true };
    }

    return { hint: fault.hints[nextIndex], exhausted: false, index: nextIndex };
  });

  app.post("/scenarios/runs/:id/request-hint", async (request, reply) => {
    const body = RequestHintSchema.parse(request.body);
    const run = await app.db.scenarioRun.findUnique({
      where: { id: body.runId },
      include: { scenario: true, hintUsages: true },
    });
    if (!run) return reply.status(404).send({ error: "Run not found" });

    const fault = findFault(run.scenario.faultId);
    if (!fault) return reply.status(500).send({ error: "Fault not in library" });

    const nextIndex = run.hintUsages.length;
    if (nextIndex >= fault.hints.length) {
      return reply.status(400).send({ error: "No more hints available" });
    }

    const cost = 10;
    const now = app.clock.now();

    await app.db.hintUsage.create({
      data: {
        scenarioRunId: run.id,
        hintIndex: nextIndex,
        cost,
        usedAt: now,
      },
    });

    await app.db.scenarioRun.update({
      where: { id: run.id },
      data: { score: { decrement: cost }, hintsUsed: { increment: 1 } },
    });

    await app.db.auditLog.create({
      data: {
        action: "hint.request",
        target: run.id,
        details: { hintIndex: nextIndex, cost },
        timestamp: now,
      },
    });

    return { hint: fault.hints[nextIndex], newScore: run.score - cost };
  });

  app.post("/scenarios/runs/:id/verify", async (request, reply) => {
    const body = VerifyScenarioSchema.parse(request.body);
    const run = await app.db.scenarioRun.findUnique({
      where: { id: body.runId },
      include: { scenario: true },
    });
    if (!run) return reply.status(404).send({ error: "Run not found" });
    if (run.status !== "ACTIVE") return reply.status(400).send({ error: "Run is not active" });

    const fault = findFault(run.scenario.faultId);
    if (!fault) return reply.status(500).send({ error: "Fault not in library" });

    const facts = await gatherFaultFacts(run.scenario.faultId, app.db);
    const resolved = fault.verify(facts);
    const now = app.clock.now();

    if (resolved) {
      await app.db.scenarioRun.update({
        where: { id: run.id },
        data: {
          resolved: true,
          status: "COMPLETED",
          completedAt: now,
        },
      });
      await app.db.ticket.update({
        where: { scenarioRunId: run.id },
        data: { status: "resolved", resolvedAt: now },
      });
    }

    await app.db.auditLog.create({
      data: {
        action: "scenario.verify",
        target: run.id,
        details: { resolved, facts: facts as any },
        timestamp: now,
      },
    });

    return { resolved, currentScore: run.score };
  });
}