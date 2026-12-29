import { buildClientInstallPlan } from "@sccm/engine";
import { realMinutesAsSimMs, type Clock } from "@sccm/shared";

const API = process.env.API_URL ?? "http://localhost:4000";

interface AgentOptions {
  deviceName: string;
  clock: Clock;
  speed: number;
}

interface InstallState {
  pending: boolean;
  managementPoint: string | null;
  clientState: string;
  accessDenied: boolean;
}

async function fetchInstallState(deviceName: string): Promise<InstallState | null> {
  try {
    const res = await fetch(`${API}/api/mp/clientinstall?name=${deviceName}`);
    if (!res.ok) return null;
    return (await res.json()) as InstallState;
  } catch {
    return null;
  }
}

async function postLog(deviceName: string, entry: { file: string; severity: number; message: string; at: string }) {
  await fetch(`${API}/api/mp/logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: deviceName, entries: [entry] }),
  });
}

export async function runAgent({ deviceName, clock, speed }: AgentOptions) {
  const initial = await fetchInstallState(deviceName);
  // A restart must not stop heartbeats: rehydrate installed state from the MP
  let clientInstalled = initial?.clientState === "ACTIVE" || initial?.clientState === "INACTIVE";
  let heartbeatFailures = 0;
  console.log(`[Agent ${deviceName}] OS agent started (client installed: ${clientInstalled}).`);

  while (true) {
    if (!clientInstalled) {
      const state = await fetchInstallState(deviceName);

      if (state?.pending && state.accessDenied) {
        // Fault: push account lacks local rights; ccmsetup fails with access denied
        await postLog(deviceName, {
          file: "ccmsetup.log",
          severity: 3,
          message: "Access denied (error 5) connecting to admin$ share; client push account lacks local rights",
          at: clock.now().toISOString(),
        });
        await clock.sleep(realMinutesAsSimMs(1, speed));
        continue;
      }

      if (state?.pending && state.managementPoint) {
        console.log(`[Agent ${deviceName}] Pending install detected. Starting ccmsetup...`);
        const plan = buildClientInstallPlan(state.managementPoint);

        for (const step of plan) {
          if (step.delayMs > 0) await clock.sleep(step.delayMs);
          await postLog(deviceName, { ...step, at: clock.now().toISOString() });
        }

        const completeRes = await fetch(`${API}/api/mp/clientinstall/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: deviceName }),
        });

        if (completeRes.ok) {
          console.log(`[Agent ${deviceName}] Client install complete. Entering heartbeat loop.`);
          clientInstalled = true;
        } else {
          await clock.sleep(realMinutesAsSimMs(1, speed));
        }
        continue;
      }

      await clock.sleep(realMinutesAsSimMs(1, speed));
      continue;
    }

    try {
      const hbRes = await fetch(`${API}/api/mp/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deviceName }),
      });

      if (hbRes.ok) {
        heartbeatFailures = 0;
        const hbData = await hbRes.json();
        await clock.sleep((hbData.nextPollMins ?? 60) * 60_000);
      } else {
        heartbeatFailures += 1;
        if (heartbeatFailures === 1 || heartbeatFailures % 10 === 0) {
          console.error(`[Agent ${deviceName}] Heartbeat failed: ${hbRes.status} (failure ${heartbeatFailures})`);
        }
        await clock.sleep(realMinutesAsSimMs(1, speed));
      }
    } catch {
      heartbeatFailures += 1;
      if (heartbeatFailures === 1 || heartbeatFailures % 10 === 0) {
        console.error(`[Agent ${deviceName}] Heartbeat network error (failure ${heartbeatFailures})`);
      }
      await clock.sleep(realMinutesAsSimMs(1, speed));
    }
  }
}