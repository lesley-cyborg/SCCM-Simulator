<p align="center">
  <img src="docs/assets/banner.svg" alt="SCCM Simulator: learn Microsoft Configuration Manager by building it" width="100%">
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/status-P0%E2%80%93P7%20complete-4ade80?style=for-the-badge">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-38bdf8?style=for-the-badge">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
  <img alt="Fastify" src="https://img.shields.io/badge/Fastify-000000?style=for-the-badge&logo=fastify&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-336791?style=for-the-badge&logo=postgresql&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white">
</p>

<p align="center">
  <a href="#about">About</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#demo-walkthrough">Demo</a> ·
  <a href="#fault-scenarios-p7">Scenarios</a> ·
  <a href="#troubleshooting">Troubleshooting</a>
</p>

---

## About

**SCCM Simulator** is a web-based simulator of Microsoft Configuration Manager (SCCM / MECM). It exists for one reason: the fastest way to understand a complex product is to rebuild its core mechanics and watch them work.

The console looks and behaves like Configuration Manager. A site server stores data and compiles policy. Simulated clients check in on a timer, fetch policy, act on it and write logs named after the real ones. It is a learning tool and does not manage real computers.

### The idea that makes it realistic

The console never changes a device directly. Every action becomes data on the site server, which compiles policy per device. Clients collect that policy when they next poll. That is why a deployment can be late, stuck or wrong, just as in the real product, and why troubleshooting is worth practising.

### Topics you learn

| Topic | What you see and practise |
| --- | --- |
| **Discovery and client health** | Discovery methods, boundaries and boundary groups, client installation, heartbeat, active and inactive clients |
| **Collections** | Direct, include, exclude and query rules, limiting collections, evaluation schedules |
| **Application deployment** | Detection rules, requirements, content distribution, Available and Required deployments, supersedence |
| **Software updates** | Update catalogue, automatic deployment rules, maintenance windows, deadlines |
| **Compliance settings** | Configuration items, baselines, remediation, compliance reporting and CSV export |
| **OS deployment** | Task sequences, step conditions, PXE boot for unknown computers, `smsts.log` |
| **Troubleshooting** | A fault injector, tickets, scoring and hints: find the cause from logs and the console |

### Engineering topics

| Topic | Approach |
| --- | --- |
| **Simulation clock** | One injected clock drives every schedule, so a day can pass in seconds and tests are deterministic |
| **Pure engine** | Business logic is pure functions with no I/O in `packages/engine` |
| **Client and server separation** | Agents reach the site server over HTTP only, as a real client reaches a management point |
| **Two API surfaces** | Console API and Management Point API kept strictly apart |
| **Realistic logging** | Real log file names in a CMTrace-style viewer |
| **Monorepo** | pnpm workspaces with strict one-way package dependencies |
| **Schema evolution** | Prisma migrations, idempotent seeds |

### Who it is for

- IT and endpoint administrators learning Configuration Manager concepts before touching production
- Students in network security, systems administration or DevOps who want to see how endpoint management works
- Developers interested in simulation design, state machines and policy-based systems

### Repository topics

```
sccm  mecm  microsoft-configuration-manager  endpoint-management  simulator
learning-project  it-administration  typescript  nextjs  fastify  prisma
postgresql  pnpm-workspace  monorepo  devops  cybersecurity
```

> **Status:** P7 complete. Integration with the Help Desk and AD simulator is next. See [docs/PLAN.md](docs/PLAN.md) for the checklist.

<p align="center">
  <img src="docs/assets/roadmap.svg" alt="Roadmap: phases P0 Foundation to P7 Scenarios, all complete" width="100%">
</p>

## Architecture

```mermaid
flowchart LR
    Console[Web Console<br/>Next.js] -->|/api/console/*| API[Site Server<br/>Fastify]
    Agents[Simulated Clients<br/>Node agents] -->|/api/mp/*| API
    Poller[PXE Poller] -->|/api/mp/pxe/*| API
    API --> DB[(PostgreSQL)]
    API --> Engine[Engine<br/>Pure logic]
    Agents --> Engine
    Poller --> Engine
    Clock[Sim Clock] --> API
    Clock --> Agents

    subgraph Workspaces
        A[Assets & Compliance]
        B[Software Library]
        C[Monitoring]
        D[OSD]
        E[Reporting]
        F[Scenarios]
    end
```

### Data flow

```mermaid
sequenceDiagram
    participant Admin as Admin (Console)
    participant Site as Site Server (API)
    participant DB as PostgreSQL
    participant Agent as Simulated Client

    Admin->>Site: Create deployment
    Site->>DB: Write deployment + policy
    loop Every poll interval
        Agent->>Site: GET /api/mp/policy
        Site-->>Agent: Policy payload
        Agent->>Agent: Evaluate requirements
        Agent->>Site: GET /api/mp/content/:id
        Agent->>Agent: Download + install
        Agent->>Site: POST /api/mp/install-complete
        Site->>DB: Update state + log
    end
    Admin->>Site: GET /api/console/deployments/:id/compliance
    Site-->>Admin: Compliance report
```

## What you learn by building it

| Phase | You build | SCCM concept | Status |
| --- | --- | --- | --- |
| P0 | Schema, seed data, console shell | Console workspaces, resources | ✅ Done |
| P1 | Discovery, boundaries, client install, heartbeat | Discovery, client health | ✅ Done |
| P2 | Direct and query rules, limiting collections | Collections | ✅ Done |
| P3 | Applications, detection rules, content, deployments | Application model, policy | ✅ Done |
| P4 | Update catalogue, automatic deployment rules, maintenance windows | Software updates | ✅ Done |
| P5 | Configuration items, baselines, remediation, reports | Compliance settings | ✅ Done |
| P6 | Task sequence editor and runner, PXE | OS deployment | ✅ Done |
| P7 | Fault injector, tickets, scoring, hints, guided tour | Troubleshooting | ✅ Done |

## What's implemented

### Core mechanics

- **Simulation clock**: one real second is 60 simulated minutes by default (configurable with `SIM_SPEED`)
- **Realistic log files**: `ccmsetup.log`, `PolicyAgent.log`, `AppEnforce.log`, `UpdatesDeployment.log`, `DCMAgent.log`, `smsts.log` and more, in a CMTrace-style viewer
- **Two API surfaces**: Console API (`/api/console/*`) and Management Point API (`/api/mp/*`), kept strictly separate
- **Pure engine**: all business logic lives in `packages/engine` as pure functions with no I/O, fully tested

### Workspaces

- **Assets and Compliance**: devices, users, collections (query, direct, include and exclude rules), compliance settings (configuration items, baselines)
- **Software Library**: applications with deployment types, content distribution, software updates with automatic deployment rules
- **Monitoring**: client status, deployments, PXE runs, log viewer
- **OSD**: task sequence editor, PXE deployment monitoring
- **Reporting**: client health, deployment compliance, update compliance, CSV export
- **Scenarios**: fault injector with 6 built-in faults, ticket model, scoring, hints, guided tour

### Fault scenarios (P7)

| # | Scenario | Category | Difficulty |
| --- | --- | --- | --- |
| 1 | Content not distributed to any DP | Application | Easy |
| 2 | Limiting collection excludes the device | Collection | Medium |
| 3 | No maintenance window for updates | Update | Medium |
| 4 | Firewall disabled, remediation off | Compliance | Medium |
| 5 | Task sequence step always fails | OSD | Hard |
| 6 | Agent offline on a device | Client | Easy |

## What's next

- **Integration**: tickets flow into the Help Desk simulator, and discovery reads from the AD simulator
- **Role-based administration**: a limited help desk role with an audit trail of console actions
- **More scenarios**: multi-step faults and cross-category issues
- **Software Center**: a per-device client UI for available deployments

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

# Prisma migrate needs to create a temporary shadow database.
# Give your Postgres user that permission once (replace ninja with your user):
sudo -u postgres psql -c "ALTER ROLE ninja CREATEDB;"

pnpm install
pnpm approve-builds                                # select all four packages, then confirm
pnpm --filter @sccm/api exec prisma generate
pnpm --filter @sccm/api exec prisma migrate dev
pnpm db:seed
```

A successful seed prints `Devices: 50, users: 50` along with the P1 to P7 seed summaries.

## Commands

| Command | Does |
| --- | --- |
| `pnpm dev` | Run API, web console, agents and PXE poller together |
| `pnpm check` | Typecheck all packages and run all tests |
| `pnpm test` | Run the engine and API tests |
| `pnpm db:seed` | Seed users, devices, collections, applications, updates, baselines, task sequences and scenarios |
| `pnpm --filter @sccm/api exec prisma migrate dev` | Apply schema migrations |
| `pnpm --filter @sccm/api exec prisma studio` | Open Prisma Studio to browse the database |

## Configuration

| Variable | Used by | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | api | PostgreSQL connection string |
| `API_PORT` | api | Site server port, default 4000 |
| `SIM_SPEED` | api, agent | Clock multiplier, default 60 (one real second is one simulated minute) |
| `API_URL` | agent | Site server URL the agents poll, default `http://localhost:4000` |

## Project layout

```
packages/
  shared/     enums, zod schemas, clock interface
  engine/     pure logic: collections, policy, detection, updates, compliance, task sequences, faults
  api/        site server, Prisma schema, routes, seed, migrations
  agent/      simulated client processes and PXE poller
  web/        Next.js console
docs/         plan, architecture, fidelity notes, README assets
```

The full tree is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Demo walkthrough

1. Run `pnpm dev`.
2. Open `http://localhost:3000` to see the Configuration Manager-style console.
3. **Watch discovery**: go to **Monitoring → Logs** and filter by `adsysdis.log` or `ddm.log`.
4. **Watch client install**: filter by `ccmsetup.log` for a device with no client.
5. **Watch application deployment**: go to **Software Library → Applications**, open Notepad++ and see devices install it through `AppEnforce.log`.
6. **Watch patching**: go to **Software Library → Software Updates** and see updates install through `UpdatesDeployment.log`.
7. **Watch compliance**: go to **Assets and Compliance → Compliance Settings → Baselines** and see remediation through `DCMAgent.log`.
8. **Watch OSD**: go to **OSD → PXE Deployments** and see task sequences run through `smsts.log`.
9. **Try a scenario**: go to **Scenarios**, click **Take the guided tour**, then start a scenario.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `ERR_PNPM_IGNORED_BUILDS` | pnpm blocked install scripts. Run `pnpm approve-builds` and select all four. |
| `Environment variable not found: DATABASE_URL` | Create `packages/api/.env` from `.env.example`. |
| `does not provide an export named 'PrismaClient'` | The client is not generated. Run `pnpm --filter @sccm/api exec prisma generate`. |
| `P2002: Unique constraint failed` | The seed is not idempotent for that record. Use `upsert` or reset the database. |
| `P1001: Can't reach database server` | PostgreSQL is not running, or the host and port in `DATABASE_URL` are wrong. |
| `P3014: could not create the shadow database` | The Postgres user cannot create databases. Run `ALTER ROLE <user> CREATEDB;` as the postgres superuser. |
| `Drift detected` on `migrate dev` | The tables were created with `db push`. Run `prisma migrate reset --force --skip-seed`, then `migrate dev` and `pnpm db:seed`. This deletes local data only. |
| `Failed to fetch` in the console | The API server is not running. Check the terminal for crashes. |
| `ETIMEDOUT` in Next.js dev logs | A harmless Next.js telemetry check. Safe to ignore. |

## Fidelity and limits

The simulator teaches how the parts relate. It does not model real installation, SQL sizing, PKI or PXE networking. Where behaviour is simplified, [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) lists it in the fidelity table. Check any feature against Microsoft Learn before relying on it for real work.

Key simplifications:

- Collection queries use JSON condition trees instead of WQL
- Content transfer uses a constant 10 MB/s delay instead of BITS
- Discovery reads seed data instead of LDAP
- PXE boot is simulated through API polling instead of real DHCP and UDP
- Task sequence conditions use variable equality instead of WMI queries

## Working with an AI assistant

[AGENTS.md](AGENTS.md) holds the rules and context an AI coding assistant should follow in this repo.

## Contributing

Work in phases, commit small, and keep `pnpm check` green. Use conventional commit messages such as `feat(engine): evaluate query collection rules`.

## Licence

Released under the MIT licence. See [LICENSE](LICENSE). This project is independent and is not affiliated with or endorsed by Microsoft.
