# SCCM Simulator

A web-based simulator of Microsoft Configuration Manager (SCCM / MECM), built to learn how the product works by implementing its core mechanics: discovery, collections, application deployment, patching, compliance and OS deployment.

It is a learning tool. The console looks and behaves like Configuration Manager, a site server stores and compiles policy, and simulated clients check in, fetch policy, act on it and write logs named after the real ones. It does not manage real computers.

> **Status:** P0 foundation in progress. The schema and seed data work. See [docs/PLAN.md](docs/PLAN.md) for the checklist.
> **Status:** P1 complete. P2 (Collections) next. See docs/PLAN.md.
> **Status:** P2 complete. P3 (applications) next. See docs/PLAN.md.


## What you learn by building it

| Phase | You build | SCCM concept |
| --- | --- | --- |
| P0 | Schema, seed data, console shell | Console workspaces, resources |
| P1 | Discovery, boundaries, client install, heartbeat | Discovery, client health |
| P2 | Direct and query rules, limiting collections | Collections |
| P3 | Applications, detection rules, content, deployments | Application model, policy |
| P4 | Update catalogue, automatic deployment rules, maintenance windows | Software updates |
| P5 | Configuration items, baselines, remediation, reports | Compliance settings |
| P6 | Task sequence editor and runner | OS deployment |
| P7 | Fault injector, tickets, Help Desk link | Troubleshooting |

## How it works

The console never changes a device directly. Every action becomes data on the site server, which compiles policy per device. Simulated clients poll for that policy on a timer, act on it and report back through status messages and logs. This is why a deployment can be late, stuck or wrong, just like the real product.

```
Console (web)  ->  API / site server  <-  Agents (simulated clients)
                         |
                    PostgreSQL
```

Details are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Prerequisites

- Node.js 20 or newer
- pnpm
- PostgreSQL 14 or newer, running locally, with an empty database

## Quick start

```bash
git clone <your-repo-url> SCCM-Simulator
cd SCCM-Simulator

cp packages/api/.env.example packages/api/.env     # then set DATABASE_URL
createdb sccm_sim                                  # if the database does not exist

pnpm install
pnpm approve-builds                                # select all four packages, then confirm
pnpm --filter @sccm/api exec prisma generate
pnpm db:push
pnpm db:seed
```

A successful seed prints `Devices: 50, users: 50`.

## Commands

| Command | Does | Available |
| --- | --- | --- |
| `pnpm db:push` | Apply the Prisma schema to the database | P0 |
| `pnpm db:seed` | Seed users, devices and built-in collections | P0 |
| `pnpm dev` | Run API, web console and agents together | P0 console |
| `pnpm check` | Typecheck, lint and run all tests | P0 console |
| `pnpm test` | Run the engine and API tests | P0 console |
| `pnpm sim:speed <n>` | Set the simulation clock speed | P1 |

## Configuration

| Variable | Used by | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | api | PostgreSQL connection string |
| `API_PORT` | api | Site server port, default 4000 |
| `SIM_SPEED` | api, agent | Clock multiplier, default 60 (one real second is one simulated minute) |

## Project layout

```
packages/
  shared/   enums, zod schemas, clock interface
  engine/   pure logic: collections, policy, detection, updates, compliance
  api/      site server, Prisma schema, routes, seed
  agent/    simulated client processes
  web/      Next.js console
docs/       plan, architecture, fidelity notes
```

The full tree is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Run `scripts/scaffold.sh` to create the empty folders.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `ERR_PNPM_IGNORED_BUILDS` | pnpm blocked install scripts. Run `pnpm approve-builds` and select all four. |
| `Environment variable not found: DATABASE_URL` | Create `packages/api/.env` from `.env.example`. |
| `does not provide an export named 'PrismaClient'` | The client is not generated. Run `pnpm --filter @sccm/api exec prisma generate`. |
| `Attribute "@id" can only be defined once` | A model has two `@@id` lines. Use one `@id` and `@@unique` constraints instead. |
| `P1001: Can't reach database server` | PostgreSQL is not running, or the host and port in `DATABASE_URL` are wrong. |

## Fidelity and limits

The simulator teaches how the parts relate. It does not model real installation, SQL sizing, PKI or PXE networking. Where behaviour is simplified, [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) lists it in the fidelity table. Check any feature against Microsoft Learn before relying on it for real work.

## Working with an AI assistant

[CLAUDE.md](CLAUDE.md) holds the rules and context an AI coding assistant should follow in this repo. Copy it to `AGENTS.md` if you use a tool that expects that name.

## Contributing

Work in phases, commit small, and keep `pnpm check` green. Use conventional commit messages such as `feat(engine): evaluate query collection rules`.

## Licence

This project is independent and is not affiliated with or endorsed by Microsoft.
