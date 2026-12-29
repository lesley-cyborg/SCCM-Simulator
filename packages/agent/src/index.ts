import { NOVATIDE_DOMAIN, SIMULATION } from "@sccm/shared";

console.log(`SCCM Agent starting on ${NOVATIDE_DOMAIN}`);
console.log(`Policy interval: ${SIMULATION.POLICY_INTERVAL_SECONDS}s`);

// TODO: Implement client check-in loop
// 1. Check in to site server
// 2. Fetch policy
// 3. Run policy (install apps, etc.)
// 4. Report status back

import { startScheduler } from "./scheduler.js";



startScheduler();