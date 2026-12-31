import { apiGet } from "@/lib/api";

interface Run {
  id: string;
  status: string;
  currentStep: number;
  startedAt: string | null;
  completedAt: string | null;
  device: { name: string };
  taskSequence: { name: string };
}

export default async function PxeMonitoringPage() {
  // Fetch all runs across all task sequences
  const { data: taskSequences } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/taskSequences?pageSize=100");
  
  let allRuns: Run[] = [];
  for (const ts of taskSequences) {
    const { runs } = await apiGet<{ runs: Run[] }>(`/api/console/taskSequences/${ts.id}/runs`);
    allRuns = allRuns.concat(runs.map((r) => ({ ...r, taskSequence: { name: ts.name } })));
  }
  allRuns.sort((a, b) => (b.startedAt || "").localeCompare(a.startedAt || ""));

  const statusColor = (s: string) => {
    if (s === "SUCCESS") return "#2e7d32";
    if (s === "FAILED") return "#c62828";
    if (s === "RUNNING") return "#1976d2";
    return "#757575";
  };

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>PXE Deployments · {allRuns.length} runs</span></div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Device</th>
                <th>Task Sequence</th>
                <th>Status</th>
                <th>Current Step</th>
                <th>Started</th>
                <th>Completed</th>
              </tr>
            </thead>
            <tbody>
              {allRuns.length === 0 && (
                <tr><td colSpan={6} className="mono">No PXE runs yet. Unknown computers will appear here when they PXE boot.</td></tr>
              )}
              {allRuns.map((r) => (
                <tr key={r.id}>
                  <td>{r.device.name}</td>
                  <td>{r.taskSequence.name}</td>
                  <td style={{ color: statusColor(r.status), fontWeight: 600 }}>{r.status}</td>
                  <td className="mono">{r.currentStep}</td>
                  <td className="mono">{r.startedAt ? new Date(r.startedAt).toLocaleString() : "—"}</td>
                  <td className="mono">{r.completedAt ? new Date(r.completedAt).toLocaleString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About PXE deployments</h3>
        <p>When an unknown computer PXE boots, the PXE poller picks it up and runs the task sequence. Filter <code className="mono">smsts.log</code> in the Log Viewer to see step-by-step execution.</p>
      </section>
    </>
  );
}