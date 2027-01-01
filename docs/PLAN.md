# Project plan

Legend: [x] done, [ ] to do. Update this file as work lands.

## Working agreement

Each phase is a vertical slice: schema, engine logic with tests, API, agent behaviour, console UI, logs, one or more faults, and a fidelity note. A phase is finished only when its **Done when** statement can be demonstrated and `pnpm check` passes. Build in order. Do not start a phase early.

Rough pace for evenings and weekends: P0 one week, P1 to P3 two weeks each, P4 to P6 two weeks each, P7 two weeks.

## Cross-cutting design

**Simulation clock.** One clock service drives all schedules. Speed is a multiplier (default 60, so one real second is one simulated minute). Intervals such as the 60-minute policy poll, maintenance windows and deadlines all use it. Tests inject a fake clock.

**Realistic delay.** Nothing is instant. Discovery runs on a schedule, collections evaluate on a schedule, clients poll for policy and downloads take time based on content size. Delay is the main thing the simulator teaches.

**Logs.** Each agent and server component appends to named log files in the database (`LogEntry`). The console has a CMTrace-style viewer with search, severity colouring and a per-device filter.

**Testing.** Engine functions get unit tests with a fake clock. API routes get integration tests against a test database. Agents get scenario tests that run a simulated day in seconds.

## P0: Foundation

- [x] Monorepo, Prisma schema, idempotent seed (50 users, 50 devices, All Systems, All Users)
- [x] Add `packages/shared` with enums, zod schemas and the `Clock` interface
- [x] Add `packages/engine` with Vitest set up and one passing test
- [x] Switch from `db push` to `prisma migrate dev`, commit the first migration
- [x] Fastify API: `/health`, paginated `GET /devices`, `/users`, `/collections`, `GET /collections/:id/members`
- [x] Next.js console shell: left workspace bar (Assets and Compliance, Software Library, Monitoring, Administration), tree pane, list pane, details pane, ribbon
- [x] Root scripts: `dev`, `check`, `test`; `scripts/scaffold.sh` run
- [x] CI-style local check: typecheck, lint, test

**Done when:** 50 devices appear under Assets and Compliance > Devices, All Systems shows 50 members, and `pnpm check` is green.

## P1: Discovery, boundaries and client install

Concepts: site system roles, discovery methods, boundaries and boundary groups, client installation, heartbeat, client health.

Schema additions: `SiteSystem` (roles MP, DP, SUP), `Boundary` (IP range), `BoundaryGroup`, `BoundaryGroupMember`, `DiscoveryMethod`, `ClientSettingProfile`. Add `resourceId` to `Device` (start at 16777220 and increment, as in the real product).

- [x] Seed devices as unmanaged, and some as undiscovered
- [x] Active Directory System Discovery job creates device records on a schedule (`adsysdis.log`, `ddm.log`)
- [x] Boundary and boundary group pages, with site system assignment for content location
- [x] Client push installation: install takes time, writes `ccmsetup.log` and `ClientLocation.log`, fails if the device is outside every boundary group
- [x] Agent process per device: heartbeat on its interval, client state ACTIVE or INACTIVE based on last contact
- [x] Heartbeat Discovery updates the record
- [x] Client settings profile (policy polling interval, inventory interval) applied to devices
- [x] Client status view: active, inactive, no client

- [x] Faults: device outside all boundaries; client push account lacks rights; agent offline.

**Done when:** a newly discovered device gets a client, appears as active, and you can trace the install across the logs.

## P2: Collections

Concepts: device and user collections, membership rules, limiting collections, evaluation schedules.

Schema additions: finish `CollectionRule` (include and exclude), add evaluation schedule fields and `lastEvaluated`.

- [x] Query rule format: a JSON tree of conditions (field, operator, value) joined by AND and OR. Fields include OS, name, IP subnet, client state, department of primary user. Not WQL; note it in the fidelity table
- [x] Engine: evaluate direct, include, exclude and query rules, constrained by the limiting collection
- [x] Full evaluation on a schedule, incremental evaluation every few simulated minutes (`colleval.log`)
- [x] Reject circular limiting collections
- [x] Console: Create Collection wizard, membership rules tab, members list with refresh
- [x] Built-in collections (All Systems, All Desktop and Server Clients, All Unknown Computers, All Users)

- [x] Faults: device missing from a collection because the limiting collection excludes it; rule never evaluated.

**Done when:** a query collection updates itself shortly after a device's OS or state changes, and the evaluation shows in `colleval.log`.

## P3: Applications and deployments

Concepts: the application model, detection methods, requirements, content distribution, policy, deployment purposes, Software Center.

Schema additions: finish `DeploymentType` (detection rule types: file, registry, script; requirements), `DistributionPointContent`, `InstalledApp`, deployment schedule fields.

- [x] Application and deployment type editor with detection rule and install command
- [x] Content distribution to distribution points, with status per DP (`distmgr.log`)
- [x] Engine: policy compiler that resolves collection membership, deployment purpose and requirements into per-device policy
- [x] Agent: poll policy on the configured interval (`PolicyAgent.log`, `PolicyEvaluator.log`), evaluate requirements (`AppIntentEval.log`), run detection (`AppDiscovery.log`)
- [x] Agent: locate and download content using boundary groups, with delay based on size (`LocationServices.log`, `ContentTransferManager.log`)
- [x] Agent: install, then re-run detection, report state (`AppEnforce.log`, `execmgr.log`)
- [x] Available deployments show in a per-device Software Center page, Required ones install by deadline
- [x] Supersedence between applications
- [x] Deployment monitoring: compliance by state, with per-device detail

- [x] Faults: content not on any distribution point; wrong detection rule (install succeeds, reports failure); requirement not met; device outside the DP's boundary group.

**Done when:** a Required app installs on a target device only after content is distributed and policy has been fetched, and every step is visible in the logs.

## P4: Software updates

Concepts: software update point, synchronisation, software update groups, automatic deployment rules, maintenance windows, deadlines.

Schema additions: `Update`, `UpdateGroup`, `AutomaticDeploymentRule`, `MaintenanceWindow`, `UpdateDeployment`, `DeviceUpdateState`.

- [x] Seed an update catalogue with classifications, severity and release dates
- [x] SUP sync job adds new updates on a schedule (`wsyncmgr.log`)
- [x] ADR engine: filter updates by criteria, create or extend a group, deploy to a collection
- [x] Maintenance windows on collections; installs wait for a window unless past deadline
- [x] Agent: update scan (`ScanAgent.log`, `WUAHandler.log`), install and reboot handling (`UpdatesDeployment.log`)
- [x] Patch compliance view per update and per device

- [x] Faults: device in no maintenance window; ADR targets the wrong collection; scan never completes.

**Done when:** a patch is held until the window opens, installed before its deadline on pilot devices first, and reported as compliant.

## P5: Compliance settings and reporting

Concepts: configuration items, baselines, remediation, reports.

Schema additions: `ConfigItem`, `ConfigRule`, `Baseline`, `BaselineDeployment`, `DeviceCompliance`, device facts (firewall, BitLocker, local admins).

- [x] Device facts model so rules have something to check
- [x] Config items with rules (registry or script style) and optional remediation
- [x] Baselines, deployed to collections with an evaluation schedule (`DCMAgent.log`)
- [x] Compliance aggregation and a report page for baselines, patch status and application status
- [x] CSV export with timestamps, useful as audit evidence

Faults: firewall disabled on a device; remediation turned off; a rule that evaluates the wrong setting.

**Done when:** a disabled firewall is detected, remediated and shown as compliant in a report you could hand to a manager.

## P6: Operating system deployment

Concepts: boot images, task sequences, PXE, unknown computers, variables, error handling.

Schema additions: `BootImage`, `OsImage`, `TaskSequence`, `TaskSequenceStep`, `TaskSequenceVariable`, `TaskSequenceRun`.

- [x] Task sequence editor with ordered steps and conditions
- [x] Step types: partition, apply OS, apply drivers, install application, join domain, install client
- [x] Runner on the agent with per-step logging (`smsts.log`), variables and continue-on-error
- [x] PXE simulation for unknown computers, with a password option
- [x] Deployment restricted to a collection, with a safeguard against targeting All Systems

- [] Faults: missing package; step condition always false; domain join account failing.

**Done when:** a blank device runs every step in order, a failed step stops the sequence, and the failure is found from `smsts.log`.

## P7: Troubleshooting mode and integration

- [x] Fault injector: apply one hidden fault from the library to a lab scenario
- [x] Ticket model: each fault raises a ticket with a symptom only
- [x] Verification: the app checks that the cause is fixed, not just that the symptom is gone
- [x] Scoring and a hint system that points to the right log
- [x] Console actions to fix faults (distribute content, install client, add maintenance window, enable remediation)
- [x] Guided tour for first-time learners
- [ ] Integration with the Help Desk and AD simulator: tickets flow into the help desk, discovery can read AD users and OUs
- [ ] Role-based administration with a limited help desk role and an audit trail of console actions

**Done when:** you can start a scenario, receive a ticket, diagnose it using only the console and logs, and have the fix verified.

## Decision log

Record decisions here with a date and a one-line reason.

- Agents use HTTP only, so the simulator keeps the real separation between client and site server.
- Query rules use a JSON format instead of WQL to keep the first version small.
- 2026-12-24: Console chrome uses a hand-written CSS design system; the Tailwind/PostCSS pipeline was not compiling in the monorepo and plain CSS is deterministic here.
- 2026-12-24: Collection selection and device selection use ?id= query params (server-rendered), no client state, matching App Router conventions.
- 2026-12-24: Resource ID column deferred to P1, when Device.resourceId exists.
- 2026-12-29: P1 fault knobs are boolean Device columns; the P7 Fault model replaces them.
- 2026-12-29: Agents rehydrate client state from /api/mp/clientinstall on start so restarts never stop heartbeats.
- 2026-12-29: Seed ships three fault fixtures (NT-WS-035/036/037) so P1 faults stay demonstrable.
- 2026-12-29: Agent failure retries throttled to one wall-clock minute; success-path polling stays on the client-settings domain interval.
- P2 keeps String cuid ids on P0 models; new Collection limiting/eval fields follow existing id types. and Built-in eval defaults match real product: full daily (1440 min), incremental 5 min.
- P2 evaluates DEVICE collections only; rule-less collections keep direct membership. Background services are disabled under NODE_ENV=test so integration tests own the database.
- P2 wizard creates DEVICE collections; rule saves replace the set; reference/limiting validation lives in engine.
- 2026-12-29: P2 faults are demonstrated via seed fixtures and UI hints rather than a separate fault injector (P7).
- 2026-12-29: Collection evaluation uses a 5-min incremental cycle; manual refresh is provided for the demo.


## Risks

- Scope creep. Mitigation: phases are strictly ordered and each ends with a demo.
- Fidelity drift. Mitigation: the fidelity table and `// FIDELITY:` markers.
- Time-based tests become flaky. Mitigation: the injected clock, never real timers in tests.
