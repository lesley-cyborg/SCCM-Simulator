import { runTaskSequence, type TaskSequenceStepInput, type TaskSequenceRunContext } from "@sccm/engine";
import type { Clock } from "@sccm/shared";

const API = process.env.API_URL ?? "http://localhost:4000";

interface PxePollerOptions {
  clock: Clock;
  speed: number;
}

async function postLog(deviceId: string, entry: { file: string; severity: number; message: string; at: string }) {
  await fetch(`${API}/api/mp/logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId, entries: [entry] }),
  });
}

export async function runPxePoller({ clock, speed }: PxePollerOptions) {
  console.log("[PXE Poller] Starting PXE poller for unknown computers...");

  while (true) {
    try {
      const res = await fetch(`${API}/api/mp/pxe/pending?name=pxe-poller`);
      if (res.ok) {
        const { pending } = await res.json();

        for (const item of pending) {
          console.log(`[PXE Poller] Unknown computer ${item.deviceName} is pending PXE boot for TS "${item.taskSequenceName}"`);

          await postLog(item.deviceId, {
            file: "smsts.log",
            severity: 1,
            message: `PXE boot initiated for task sequence "${item.taskSequenceName}"`,
            at: clock.now().toISOString(),
          });

          // Start the run
          const startRes = await fetch(`${API}/api/mp/pxe/start`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ deviceId: item.deviceId, taskSequenceId: item.taskSequenceId }),
          });

          if (!startRes.ok) {
            await postLog(item.deviceId, {
              file: "smsts.log",
              severity: 3,
              message: `Failed to start task sequence run`,
              at: clock.now().toISOString(),
            });
            continue;
          }

          const { runId, variables } = await startRes.json();

          // Run the task sequence
          const steps: TaskSequenceStepInput[] = item.steps;
          const context: TaskSequenceRunContext = { variables, currentStep: 0 };

          await postLog(item.deviceId, {
            file: "smsts.log",
            severity: 1,
            message: `Executing ${steps.length} steps...`,
            at: clock.now().toISOString(),
          });

          // Execute steps one by one with logging
          let finalContext = { ...context };
          let allSuccess = true;

          for (const step of steps) {
            await postLog(item.deviceId, {
              file: "smsts.log",
              severity: 1,
              message: `Starting step: "${step.name}" (type: ${step.stepType})`,
              at: clock.now().toISOString(),
            });

            // Simulate step execution delay
            await clock.sleep(2000);

            // Call the engine to execute the step
            const { executeStep } = await import("@sccm/engine");
            const result = executeStep(step, finalContext);

            // Report step completion
            await fetch(`${API}/api/mp/pxe/step-complete`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                runId,
                stepId: step.id,
                stepName: step.name,
                success: result.success,
                message: result.message,
                newVariables: result.newVariables,
              }),
            });

            if (result.newVariables) {
              finalContext.variables = { ...finalContext.variables, ...result.newVariables };
            }

            if (!result.success && !step.continueOnError) {
              allSuccess = false;
              await postLog(item.deviceId, {
                file: "smsts.log",
                severity: 3,
                message: `Step "${step.name}" failed. Task sequence stopped.`,
                at: clock.now().toISOString(),
              });
              break;
            }
          }

          // Report run completion
          const status = allSuccess ? "SUCCESS" : "FAILED";
          await fetch(`${API}/api/mp/pxe/complete`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              runId,
              status,
              finalVariables: finalContext.variables,
            }),
          });

          await postLog(item.deviceId, {
            file: "smsts.log",
            severity: status === "SUCCESS" ? 1 : 3,
            message: `Task sequence completed: ${status}`,
            at: clock.now().toISOString(),
          });
        }
      }
    } catch (err) {
      // Ignore poller errors, wait for next cycle
    }

    // Poll every 30 simulated seconds
    await clock.sleep(30_000);
  }
}