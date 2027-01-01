# Architecture

## Folder structure

```
SCCM-Simulator/
├── CLAUDE.md                 AI assistant instructions
├── README.md
├── package.json              root scripts
├── pnpm-workspace.yaml
├── docs/
│   ├── PLAN.md               phases, checklist, decision log
│   └── ARCHITECTURE.md       this file
├── scripts/
│   └── scaffold.sh           creates empty folders
└── packages/
    ├── shared/               imported by every other package
    │   └── src/
    │       ├── enums/        client state, purpose, collection type
    │       ├── schemas/      zod request and response schemas
    │       └── clock/        Clock interface, fake clock
    ├── engine/               pure logic, no I/O
    │   ├── src/
    │   │   ├── collections/  rule evaluation, limiting collections
    │   │   ├── policy/       policy compiler, location resolution
    │   │   ├── applications/ detection, requirements, supersedence
    │   │   ├── updates/      ADR filtering, maintenance windows
    │   │   ├── compliance/   configuration item evaluation
    │   │   └── tasksequence/ step runner
    │   └── test/
    ├── api/                  the site server
    │   ├── prisma/           schema.prisma, seed.ts, migrations/
    │   ├── src/
    │   │   ├── server.ts
    │   │   ├── routes/       console API and management point API
    │   │   ├── services/     schedulers: discovery, evaluation, sync
    │   │   └── plugins/      clock, db, logging
    │   └── test/
    ├── agent/                simulated clients
    │   ├── src/
    │   │   ├── agent.ts      one device's loop
    │   │   ├── scheduler.ts  runs many agents
    │   │   ├── handlers/     policy, content, install, scan, compliance
    │   │   └── logging/      log writers per log file
    │   └── test/
    └── web/                  Next.js console
        ├── app/
        │   ├── (console)/
        │   │   ├── assets/        devices, users, collections
        │   │   ├── software/      applications, packages, updates
        │   │   ├── monitoring/    deployments, client status, logs
        │   │   └── administration/ sites, boundaries, settings
        │   └── software-center/   per-device client UI
        ├── components/
        └── lib/
```

## Dependency rule

```
web  ->  shared
api  ->  engine, shared
agent -> engine, shared
engine -> shared
shared -> (nothing in the repo)
```

The agent never imports the database layer. It reaches the site server only through the management point routes, so it behaves like a real client.

## Runtime view

```mermaid
flowchart LR
  Console[Web console] -->|console API| API[Site server]
  Agents[Simulated clients] -->|management point API| API
  API --> DB[(PostgreSQL)]
  API --> Engine[Engine]
  Agents --> Engine
  Clock[Simulation clock] --> API
  Clock --> Agents
```

Flow of a deployment:

1. An admin creates a deployment in the console.
2. The site server evaluates the target collection on its schedule and compiles policy for each member.
3. Each agent polls the management point on its interval and receives the policy.
4. The agent checks requirements and detection, finds content through its boundary group, downloads it, installs and detects again.
5. The agent posts status messages and log lines. The console reads them from the database.

## Two API surfaces

| Surface | Used by | Examples |
| --- | --- | --- |
| Console API (`/api/console/*`) | web | list devices, create collection, create deployment |
| Management point API (`/api/mp/*`) | agent | send heartbeat, fetch policy, report state, append log |

Keep them separate in routes and in code. Adding console features must not require changing what agents can call.

## Data model by phase

| Phase | Main tables |
| --- | --- |
| P0 | User, Device, Collection, CollectionRule, CollectionMember, LogEntry |
| P1 | SiteSystem, Boundary, BoundaryGroup, BoundaryGroupMember, DiscoveryMethod, ClientSettingProfile |
| P2 | rule evaluation fields on Collection |
| P3 | Application, DeploymentType, Content, DistributionPointContent, Deployment, PolicyAssignment, StatusMessage, InstalledApp |
| P4 | Update, UpdateGroup, AutomaticDeploymentRule, MaintenanceWindow, DeviceUpdateState |
| P5 | ConfigItem, ConfigRule, Baseline, DeviceCompliance |
| P6 | BootImage, OsImage, TaskSequence, TaskSequenceStep, TaskSequenceRun |
| P7 | Fault, Ticket, ScenarioRun |

## Simulation clock

A single `Clock` interface (`now()`, `sleep(ms)`, `every(interval, fn)`) is injected everywhere. The real implementation scales time by `SIM_SPEED`. The fake implementation lets tests advance time manually. Domain code must not use `Date.now()` or `setTimeout`.

## Logging

`LogEntry` rows hold a device (or none for server logs), a file name, a severity and a message. Use the real file names so the habit carries over to the real product.

Server logs: `colleval.log`, `distmgr.log`, `ddm.log`, `adsysdis.log`, `wsyncmgr.log`.
Client logs: `ccmsetup.log`, `ClientLocation.log`, `PolicyAgent.log`, `PolicyEvaluator.log`, `LocationServices.log`, `ContentTransferManager.log`, `AppDiscovery.log`, `AppEnforce.log`, `AppIntentEval.log`, `execmgr.log`, `ScanAgent.log`, `WUAHandler.log`, `UpdatesDeployment.log`, `DCMAgent.log`, `smsts.log`.

## Fidelity table

Add a row whenever behaviour is simplified.

| Area | Real product | Simulator |
| --- | --- | --- |
| Collection queries | WQL against WMI classes | JSON condition tree on a fixed field set |
| Content transfer | BITS, delta replication, peer cache | Delay computed from content size |
| Discovery | LDAP queries to Active Directory | Reads seed data, later the AD simulator |
| Security | PKI or Enhanced HTTP, certificates | Not modelled |
| Hierarchy | Central admin site, primaries, secondaries | One primary site |
| Defaults | Policy poll 60 min, many 7-day cycles | Same defaults, on the simulation clock |
| Client push failures | Environmental: network, admin$ rights, account permissions | Device flags `pushAccessDenied` / `agentOffline` until the P7 fault injector |
| Simulation epoch | Real wall-clock dates | Clock epoch is real epoch × SIM_SPEED, so dates read centuries ahead; intervals unaffected |
| Agent processes | One client service per machine | In-process loop per device inside a single scheduler process |
| Client activity | Heartbeat DDR on a 7-day default cycle | Same 7-day threshold, evaluated against the simulation clock |
| Unknown computers | PXE-booting unknown machines | Undiscovered devices (resourceId null) until P6 |
| Include/exclude scope | Include rules can pull members independently of the limiting collection | Both include and exclude are intersected with the limiting collection |
| Incremental evaluation | Change-tracked deltas since last cycle | Re-evaluates every device collection each incremental cycle |
| Collection rule editing | Per-rule add/edit/remove in console | Whole rule set replaced on save || User collections | Query rules against user classes | Seed-managed direct membership in P2; wizard is device-only |
| Evaluation delay | Real product evaluates on schedule, console shows cached results | Simulator shows "Stale" badge until manual refresh or 5-min cycle |
| Detection rules | File, registry, script, MSI | File only in P3 |
| Supersedence | Complex dependency graphs | Deferred to P4 |
| Maintenance windows | Complex iCal/RRULE with exceptions | Simplified to dayOfWeek, startHour, durationMins |
| ADR execution | Creates groups and deployments on schedule | Step 1 evaluates matches; Step 2 executes deployments |
| Reporting | SSRS or Power BI integration | In-app aggregated dashboards with CSV export |
| Configuration Item remediation | Real scripts, registry edits, or WMI changes | Simulated by API call updating DeviceFacts |
| Config item types | Windows 10, Custom, Script, etc. | Simple fact-based rules (firewall, BitLocker, local admins) |
| Remediation | PowerShell scripts, registry edits | Simulated via API call updating DeviceFacts |
| Task sequence conditions | WMI queries, registry checks, file existence | Simplified to variable equality checks |
| PXE boot | Real network boot via DHCP/UDP | Simulated via API polling every 30 sim seconds |
| Task sequence variables | Full TS variable engine with conditions | Simplified to key-value store with basic condition evaluation |
| Task sequence editor | Complex GUI with condition builders | Simplified list-based editor with variable conditions |
| PXE password | Real encrypted password in AD | Optional plaintext password on deployment |
| Fault injector | Real incidents from production | Synthetic faults applied to lab data |
| Scoring | N/A | 100 base, −10 per hint, encourages diagnosis before help |
| Fault scenarios | Real incidents from production | Synthetic faults with verify functions |
| Guided tour | Interactive walkthrough | Static step-by-step page with links |


## Technology decisions

- **Fastify** for the API: small, typed and quick to test. Any equivalent is acceptable if chosen once and recorded in the decision log.
- **Next.js** (App Router) for the console, since the web package already uses it.
- **Vitest** for unit and integration tests.
- **Prisma migrations** from P1 onwards, so schema changes are reviewable.
