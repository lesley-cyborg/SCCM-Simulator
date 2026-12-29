import { SimClock } from "@sccm/shared";
import { runAgent } from "./agent.js";

const API = process.env.API_URL ?? "http://localhost:4000";

/**
 * Polls the site server health endpoint until it responds.
 */
async function waitForApi() {
  console.log("[Scheduler] Waiting for site server...");
  while (true) {
    try {
      const res = await fetch(`${API}/health`);
      if (res.ok) {
        console.log("[Scheduler] Site server is ready.");
        return;
      }
    } catch {
      // API not up yet, ignore and retry
    }
    await new Promise((resolve) => setTimeout(resolve, 1000)); 
  }
}

export async function startScheduler() {
  // 1. Wait for the API to be ready
  await waitForApi();

  const speed = Number(process.env.SIM_SPEED ?? 60);
  const clock = new SimClock(speed);
  console.log(`[Scheduler] Starting with SIM_SPEED=${speed} (1 real sec = ${speed} sim mins)`);

  try {
    // 2. Fetch ALL devices using pagination (API strictly limits pageSize to 100)
    let allDevices: any[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const res = await fetch(`${API}/api/console/devices?pageSize=100&page=${page}`);
      if (!res.ok) throw new Error(`Failed to fetch devices page ${page}: ${res.status}`);
      
      const { data, total } = await res.json();
      allDevices = allDevices.concat(data);
      hasMore = allDevices.length < total;
      page++;
    }

    const discoveredDevices = allDevices.filter((d: any) => d.resourceId !== null && !d.agentOffline);
    console.log(`[Scheduler] Spawning agents for ${discoveredDevices.length} discovered devices...`);

    // 3. Spawn an agent loop for each discovered device
    for (const device of discoveredDevices) {
      // Fire and forget so they run concurrently
      runAgent({ 
        deviceName: device.name, 
        clock, 
        speed, 
        deviceOs: device.os // <-- Added device OS for application requirements evaluation
      }).catch((err) => {
        console.error(`[Agent ${device.name}] crashed:`, err);
      });
    }
  } catch (err) {
    console.error("[Scheduler] Fatal error:", err);
    process.exit(1);
  }
}