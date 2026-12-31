import { realMinutesAsSimMs, type Clock } from "@sccm/shared";
import { buildClientInstallPlan, evaluateRequirements, isAppInstalled, canInstallUpdate, evaluateConfigRule } from "@sccm/engine";

const API = process.env.API_URL ?? "http://localhost:4000";

interface AgentOptions {
  deviceName: string;
  clock: Clock;
  speed: number;
  deviceOs: string; // Passed from scheduler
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

export async function runAgent({ deviceName, clock, speed, deviceOs }: AgentOptions) {
  const initial = await fetchInstallState(deviceName);
  // A restart must not stop heartbeats: rehydrate installed state from the MP
  let clientInstalled = initial?.clientState === "ACTIVE" || initial?.clientState === "INACTIVE";
  let heartbeatFailures = 0;
  
  // Timers for interleaved cycles (in simulated minutes)
  let nextHbInMins = 0;
  let nextAppInMins = 0;
  let nextUpdateInMins = 0;
  let nextComplianceInMins = 0;

  console.log(`[Agent ${deviceName}] OS agent started (client installed: ${clientInstalled}).`);

  while (true) {
    // --- PHASE 1: Client Install ---
    if (!clientInstalled) {
      const state = await fetchInstallState(deviceName);

      if (state?.pending && state.accessDenied) {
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
          console.log(`[Agent ${deviceName}] Client install complete. Entering maintenance loops.`);
          clientInstalled = true;
          nextHbInMins = 0; // Trigger immediate heartbeat
          nextAppInMins = 0; // Trigger immediate app policy check
        } else {
          await clock.sleep(realMinutesAsSimMs(1, speed));
        }
        continue;
      }

      await clock.sleep(realMinutesAsSimMs(1, speed));
      continue;
    }

    // --- PHASE 2: Application Management (Every 10 sim mins) ---
    if (nextAppInMins <= 0) {
      try {
        const policyRes = await fetch(`${API}/api/mp/policy?name=${deviceName}`);
        if (policyRes.ok) {
          const { policy } = await policyRes.json();
          
          for (const item of policy) {
            await postLog(deviceName, { file: "PolicyAgent.log", severity: 1, message: `Processing policy for deployment ${item.deploymentId}`, at: clock.now().toISOString() });

            // Evaluate Requirements
            const reqsMet = evaluateRequirements(deviceOs, item.requirements);
            await postLog(deviceName, { file: "AppIntentEval.log", severity: reqsMet ? 1 : 2, message: `Requirements evaluation: ${reqsMet ? 'Met' : 'Not Met'}`, at: clock.now().toISOString() });
            
            if (!reqsMet) continue;

            // Check Content
            const contentRes = await fetch(`${API}/api/mp/content/${item.contentId}?name=${deviceName}`);
            if (!contentRes.ok) {
              await postLog(deviceName, { file: "LocationServices.log", severity: 3, message: `Content ${item.contentId} not found on any DP`, at: clock.now().toISOString() });
              continue;
            }
            const { delayMs } = await contentRes.json();
            await postLog(deviceName, { file: "LocationServices.log", severity: 1, message: `Content located. Download size simulated.`, at: clock.now().toISOString() });

            // Simulate Download
            await postLog(deviceName, { file: "ContentTransferManager.log", severity: 1, message: `Starting download...`, at: clock.now().toISOString() });
            await clock.sleep(delayMs);
            await postLog(deviceName, { file: "ContentTransferManager.log", severity: 1, message: `Download complete.`, at: clock.now().toISOString() });

            // Simulate Install
            await postLog(deviceName, { file: "AppEnforce.log", severity: 1, message: `Executing install command: ${item.installCommand}`, at: clock.now().toISOString() });
            await clock.sleep(5000); // 5 sim seconds for install

            // Report Success
            const completeRes = await fetch(`${API}/api/mp/install-complete`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: deviceName, deploymentId: item.deploymentId, deploymentTypeId: item.deploymentTypeId })
            });

            if (completeRes.ok) {
              await postLog(deviceName, { file: "AppEnforce.log", severity: 1, message: `Installation successful.`, at: clock.now().toISOString() });
            } else {
              await postLog(deviceName, { file: "AppEnforce.log", severity: 3, message: `Installation failed.`, at: clock.now().toISOString() });
            }
          }
        }
      } catch (err) {
        // Ignore policy fetch errors, wait for next cycle
      }
      nextAppInMins = 10; // Run again in 10 sim minutes
    }

    // --- PHASE 3: Heartbeat (Every 60 sim mins default) ---
    if (nextHbInMins <= 0) {
      try {
        const hbRes = await fetch(`${API}/api/mp/heartbeat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: deviceName }),
        });

        if (hbRes.ok) {
          heartbeatFailures = 0;
          const hbData = await hbRes.json();
          nextHbInMins = hbData.nextPollMins ?? 60;
        } else {
          heartbeatFailures += 1;
          if (heartbeatFailures === 1 || heartbeatFailures % 10 === 0) {
            console.error(`[Agent ${deviceName}] Heartbeat failed: ${hbRes.status} (failure ${heartbeatFailures})`);
          }
          nextHbInMins = 1; // Retry in 1 sim minute
        }
      } catch {
        heartbeatFailures += 1;
        if (heartbeatFailures === 1 || heartbeatFailures % 10 === 0) {
          console.error(`[Agent ${deviceName}] Heartbeat network error (failure ${heartbeatFailures})`);
        }
        nextHbInMins = 1;
      }
    }

        // --- PHASE 4: Update Scan & Install (Every 60 sim mins) ---
    if (nextUpdateInMins <= 0) {
      try {
        const policyRes = await fetch(`${API}/api/mp/updates/policy?name=${deviceName}`);
        if (policyRes.ok) {
          const { policy, maintenanceWindows } = await policyRes.json();
          
          for (const item of policy) {
            // Check current state
            const stateRes = await fetch(`${API}/api/mp/updates/${item.id}/state?name=${deviceName}`);
            const currentState = stateRes.ok ? (await stateRes.json()).state : "Unknown";
            
            if (currentState === "Installed") continue;

            await postLog(deviceName, { file: "ScanAgent.log", severity: 1, message: `Scanning for update ${item.kbArticleId}...`, at: clock.now().toISOString() });
            await clock.sleep(2000); // Simulate scan delay
            await postLog(deviceName, { file: "WUAHandler.log", severity: 1, message: `Update ${item.kbArticleId} evaluated as Required.`, at: clock.now().toISOString() });

            // Check maintenance window
            const canInstall = canInstallUpdate(item.deadline ? new Date(item.deadline) : null, maintenanceWindows, clock.now());
            
            if (!canInstall) {
              await postLog(deviceName, { file: "UpdatesDeployment.log", severity: 2, message: `Update ${item.kbArticleId} installation deferred: outside maintenance window.`, at: clock.now().toISOString() });
              continue;
            }

            // Simulate download and install
            const downloadMs = Math.max(1000, Math.ceil(item.sizeBytes / (10 * 1024 * 1024)) * 1000);
            await postLog(deviceName, { file: "UpdatesDeployment.log", severity: 1, message: `Starting installation of ${item.kbArticleId}...`, at: clock.now().toISOString() });
            await clock.sleep(downloadMs);
            
            // Report success
            const completeRes = await fetch(`${API}/api/mp/updates/install-complete`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ name: deviceName, updateId: item.id })
            });

            if (completeRes.ok) {
              await postLog(deviceName, { file: "UpdatesDeployment.log", severity: 1, message: `Installation of ${item.kbArticleId} successful.`, at: clock.now().toISOString() });
            }
          }
        }
      } catch (err) {
        // Ignore update fetch errors, wait for next cycle
      }
      nextUpdateInMins = 60; // Run again in 60 sim minutes
    }

    // --- PHASE 5: Compliance Scan & Remediation (Every 30 sim mins) ---
    if (nextComplianceInMins <= 0) {
      try {
        const policyRes = await fetch(`${API}/api/mp/compliance/policy?name=${deviceName}`);
        if (policyRes.ok) {
          const { policy } = await policyRes.json();
          
          for (const item of policy) {
            // Fetch current facts for this device
            const factsRes = await fetch(`${API}/api/mp/device-facts?name=${deviceName}`);
            const facts = factsRes.ok ? await factsRes.json() : {};

            for (const rule of item.rules) {
              const result = evaluateConfigRule(
                { id: rule.ruleId, configItemId: rule.configItemId, factField: rule.factField, operator: rule.operator, expectedValue: rule.expectedValue },
                facts
              );

              await postLog(deviceName, { 
                file: "DCMAgent.log", 
                severity: result.isCompliant ? 1 : 2, 
                message: `Evaluated ${rule.configItemName}: Compliant=${result.isCompliant}, Actual=${JSON.stringify(result.actualValue)}`, 
                at: clock.now().toISOString() 
              });

              // Report state
              await fetch(`${API}/api/mp/compliance/report`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: deviceName,
                  baselineId: item.baselineId,
                  configItemId: rule.configItemId,
                  isCompliant: result.isCompliant,
                  actualValue: result.actualValue,
                })
              });

              // Remediate if not compliant, remediation is enabled, and it can be remediated
              if (!result.isCompliant && item.remediationEnabled && result.canRemediate) {
                await postLog(deviceName, { 
                  file: "DCMAgent.log", 
                  severity: 1, 
                  message: `Attempting remediation for ${rule.configItemName}...`, 
                  at: clock.now().toISOString() 
                });
                await clock.sleep(2000); // Simulate remediation delay

                await fetch(`${API}/api/mp/compliance/remediate`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: deviceName,
                    configItemId: rule.configItemId,
                    factField: rule.factField,
                    newValue: rule.expectedValue,
                  })
                });

                // Re-evaluate after remediation
                const newFactsRes = await fetch(`${API}/api/mp/device-facts?name=${deviceName}`);
                const newFacts = newFactsRes.ok ? await newFactsRes.json() : {};
                const newResult = evaluateConfigRule(
                  { id: rule.ruleId, configItemId: rule.configItemId, factField: rule.factField, operator: rule.operator, expectedValue: rule.expectedValue },
                  newFacts
                );

                await fetch(`${API}/api/mp/compliance/report`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: deviceName,
                    baselineId: item.baselineId,
                    configItemId: rule.configItemId,
                    isCompliant: newResult.isCompliant,
                    actualValue: newResult.actualValue,
                    remediationAttempted: true,
                  })
                });
              }
            }
          }
        }
      } catch (err) {
        // Ignore compliance fetch errors, wait for next cycle
      }
      nextComplianceInMins = 30; // Run again in 30 sim minutes
    }

    // --- SLEEP: Interleave cycles ---
    const sleepMins = Math.min(10, nextHbInMins, nextAppInMins, nextUpdateInMins, nextComplianceInMins);
    if (sleepMins > 0) {
      await clock.sleep(sleepMins * 60 * 1000);
      nextHbInMins -= sleepMins;
      nextAppInMins -= sleepMins;
      nextUpdateInMins -= sleepMins;
      nextComplianceInMins -= sleepMins;
    } else {
      await clock.sleep(60 * 1000);
      nextHbInMins = 1;
      nextAppInMins = 1;
      nextUpdateInMins = 1;
      nextComplianceInMins = 1;
    }
  }
}