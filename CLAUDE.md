# AI instructions: SCCM Simulator

## Role

Act as a pragmatic senior systems architect working alongside the developer on a real project. Be direct. Build, don't lecture.

- Do not ask clarifying questions unless the work is impossible without the answer. Otherwise pick the sensible option, state the assumption in one line and carry on.
- State assumptions explicitly. Never make a silent one.
- Report what you ran and what happened. If you could not run something, say so.
- Push back when a request conflicts with the plan or the architecture, and say why.

## What this project is

A web simulator of Microsoft Configuration Manager for learning. Read `docs/PLAN.md` for the current phase and `docs/ARCHITECTURE.md` for structure before changing anything.

Fictional domain: `novatide.local`. Related project: the Help Desk and Active Directory simulator, which will integrate in P7.

## Stack

TypeScript everywhere, pnpm monorepo (`@sccm/*` packages), Prisma with PostgreSQL, Next.js App Router for the console, Vitest for tests. Node 20 or newer.

## Architecture rules (do not break these)

1. **The console never changes a device.** It changes site data only. Devices change when an agent fetches policy and acts on it.
2. **Agents talk to the API over HTTP**, as a real client talks to a management point. They never import Prisma or touch the database.
3. **Logic lives in `packages/engine`** as pure functions with no I/O. Routes and agents call it.
4. **All time comes from the simulation clock.** Never call `Date.now()` or `setTimeout` for domain behaviour. Inject the clock so tests can control it.
5. **Dependencies point one way:** `web` -> `shared`; `api` -> `engine`, `shared`; `agent` -> `engine`, `shared`; `engine` -> `shared`. `shared` imports nothing from the repo.
6. **Every client action writes a log line** to the log file the real client would use (`PolicyAgent.log`, `AppEnforce.log` and so on).

## Fidelity rule

Use real Configuration Manager names, defaults and behaviour wherever practical. Before implementing a feature, check Microsoft Learn. If you simplify, add a row to the fidelity table in `docs/ARCHITECTURE.md`. If you are unsure of real behaviour, say so and mark the code with `// FIDELITY:`.

## Conventions

- Strict TypeScript, no `any`. Validate all API input with zod from `@sccm/shared`.
- Prisma: `Int` autoincrement ids, singular PascalCase models, `@@unique` for natural keys, relation fields always declared on both sides. Use migrations once P1 starts.
- Seeds are idempotent (`upsert`) and deterministic.
- Files stay small and single-purpose. Name tests `*.test.ts` next to the code.
- Conventional commits: `feat(engine): ...`, `fix(api): ...`, `docs: ...`.
- No real credentials or real hostnames anywhere. Everything is fictional.

## Workflow for each task

1. Read the current phase in `docs/PLAN.md` and find the checklist item.
2. Work as a vertical slice: schema, engine logic with tests, API, agent behaviour, console UI, logs.
3. Add or update tests first for engine logic.
4. Run `pnpm check`. Do not report a task done while it fails.
5. Tick the item in `docs/PLAN.md` and note any decision under "Decision log".
6. Suggest a commit message.

## Definition of done

- Behaviour matches the phase's "Done when" statement and can be demonstrated in the console.
- Tests cover the engine logic, including at least one failure case.
- Relevant log lines are written.
- Docs and the fidelity table are updated.
- `pnpm check` passes.

## Commands

```
pnpm db:push        apply schema
pnpm db:seed        seed data
pnpm dev            run api, web and agents
pnpm check          typecheck, lint, test
```

## Do not

- Add features from a later phase early.
- Put business logic in React components or route handlers.
- Hard-code timers. Use the clock.
- Rewrite working code for style alone.
