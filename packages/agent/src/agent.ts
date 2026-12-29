import { buildClientInstallPlan } from "@sccm/engine";
import type { Clock } from "@sccm/shared";

const API = process.env.API_URL ?? "http://localhost:4000";

interface AgentOptions {
  deviceName: string;
  clock: Clock;
}

export async function runAgent({ deviceName, clock }: AgentOptions) {
  console.log(`[Agent ${deviceName}] Starting...`);

  // 1. Check for pending client install
  try {
    const installRes = await fetch(`${API}/api/mp/clientinstall?name=${deviceName}`);
    if (!installRes.ok) {
      console.error(`[Agent ${deviceName}] Failed to check install status: ${installRes.status}`);
      return;
    }
    const installData = await installRes.json();

    if (installData.pending && installData.managementPoint) {
      console.log(`[Agent ${deviceName}] Pending install detected. Starting ccmsetup...`);
      const plan = buildClientInstallPlan(installData.managementPoint);

      for (const step of plan) {
        if (step.delayMs > 0) {
          await clock.sleep(step.delayMs);
        }
        
        // Write log line to site server
        await fetch(`${API}/api/mp/logs`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: deviceName,
            entries: [{
              file: step.file,
              severity: step.severity,
              message: step.message,
              at: clock.now().toISOString()
            }]
          })
        });
      }

      // Complete install
      const completeRes = await fetch(`${API}/api/mp/clientinstall/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deviceName })
      });
      
      if (completeRes.ok) {
        console.log(`[Agent ${deviceName}] Client install complete.`);
      } else {
        console.error(`[Agent ${deviceName}] Failed to complete install: ${completeRes.status}`);
        return;
      }
    }
  } catch (err) {
    console.error(`[Agent ${deviceName}] Install phase error:`, err);
    return;
  }

  // 2. Heartbeat loop
  console.log(`[Agent ${deviceName}] Entering heartbeat loop...`);
  while (true) {
    try {
      const hbRes = await fetch(`${API}/api/mp/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deviceName })
      });

      if (hbRes.ok) {
        const hbData = await hbRes.json();
        const pollMins = hbData.nextPollMins ?? 60;
        // Convert mins to ms. The clock handles the SIM_SPEED multiplier.
        await clock.sleep(pollMins * 60 * 1000);
      } else {
        console.error(`[Agent ${deviceName}] Heartbeat failed: ${hbRes.status}`);
        await clock.sleep(60 * 1000); // Retry in 1 simulated minute
      }
    } catch (err) {
      console.error(`[Agent ${deviceName}] Heartbeat network error:`, err);
      await clock.sleep(60 * 1000);
    }
  }
}