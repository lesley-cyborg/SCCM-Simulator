"use client";
import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface TaskSequence {
  id: string;
  name: string;
  description: string | null;
  bootImage: { name: string };
  osImage: { name: string };
  steps: any[];
  deployments: any[];
}

interface Run {
  id: string;
  status: string;
  currentStep: number;
  startedAt: string | null;
  completedAt: string | null;
  device: { name: string };
}

interface Props {
  taskSequence: TaskSequence;
  collectionOptions: { id: string; name: string }[];
}

export function TaskSequenceDetails({ taskSequence, collectionOptions }: Props) {
  const [tab, setTab] = useState<"steps" | "deployments" | "runs">("steps");
  const [collectionId, setCollectionId] = useState(collectionOptions.find((c) => c.name === "All Unknown Computers")?.id ?? "");
  const [pxePassword, setPxePassword] = useState("");
  const [deployMsg, setDeployMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [runs, setRuns] = useState<Run[]>([]);

  useEffect(() => {
    if (tab === "runs") {
      fetch(`${API}/api/console/taskSequences/${taskSequence.id}/runs`)
        .then((res) => res.json())
        .then((data) => setRuns(data.runs));
    }
  }, [taskSequence.id, tab]);

  async function deploy() {
    setBusy(true);
    setDeployMsg(null);
    const res = await fetch(`${API}/api/console/taskSequences/${taskSequence.id}/deploy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionId, pxePassword: pxePassword || null }),
    });
    const body = await res.json();
    setBusy(false);
    setDeployMsg(res.ok ? "Deployed. PXE poller will pick up unknown computers in this collection." : body.error);
  }

  const statusColor = (s: string) => {
    if (s === "SUCCESS") return "#2e7d32";
    if (s === "FAILED") return "#c62828";
    if (s === "RUNNING") return "#1976d2";
    return "#757575";
  };

  return (
    <section className="details">
      <h3>{taskSequence.name}</h3>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button className={`btn ${tab === "steps" ? "btn-primary" : ""}`} onClick={() => setTab("steps")}>Steps ({taskSequence.steps.length})</button>
        <button className={`btn ${tab === "deployments" ? "btn-primary" : ""}`} onClick={() => setTab("deployments")}>Deployments</button>
        <button className={`btn ${tab === "runs" ? "btn-primary" : ""}`} onClick={() => setTab("runs")}>Runs</button>
      </div>

      {tab === "steps" && (
        <div className="list-scroll" style={{ maxHeight: 240 }}>
          <table className="list-table">
            <thead><tr><th>#</th><th>Type</th><th>Name</th><th>Continue on Error</th></tr></thead>
            <tbody>
              {taskSequence.steps.map((s: any) => (
                <tr key={s.id}>
                  <td className="mono">{s.order}</td>
                  <td>{s.stepType}</td>
                  <td>{s.name}</td>
                  <td>{s.continueOnError ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: "8px 0", fontSize: 12, color: "var(--text-dim)" }}>
            <p><strong>Boot Image:</strong> {taskSequence.bootImage.name}</p>
            <p><strong>OS Image:</strong> {taskSequence.osImage.name}</p>
          </div>
        </div>
      )}

      {tab === "deployments" && (
        <div>
          <div className="list-scroll" style={{ maxHeight: 140, marginBottom: 12 }}>
            <table className="list-table">
              <thead><tr><th>Collection</th><th>PXE Password</th></tr></thead>
              <tbody>
                {taskSequence.deployments.length === 0 && <tr><td colSpan={2} className="mono">No deployments yet.</td></tr>}
                {taskSequence.deployments.map((d: any) => (
                  <tr key={d.id}>
                    <td>{d.collection.name}</td>
                    <td className="mono">{d.pxePassword ? "••••••" : "None"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h4>Deploy to Collection</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 480 }}>
            <label>Collection
              <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} style={{ width: "100%" }}>
                {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>PXE Password (optional)<input value={pxePassword} onChange={(e) => setPxePassword(e.target.value)} placeholder="Leave blank for no password" style={{ width: "100%" }} /></label>
            <button className="btn btn-primary" disabled={busy} onClick={deploy}>{busy ? "Deploying…" : "Deploy"}</button>
            {deployMsg && <p className="mono">{deployMsg}</p>}
          </div>
        </div>
      )}

      {tab === "runs" && (
        <div className="list-scroll" style={{ maxHeight: 240 }}>
          <table className="list-table">
            <thead><tr><th>Device</th><th>Status</th><th>Step</th><th>Started</th><th>Completed</th></tr></thead>
            <tbody>
              {runs.length === 0 && <tr><td colSpan={5} className="mono">No runs yet.</td></tr>}
              {runs.map((r) => (
                <tr key={r.id}>
                  <td>{r.device.name}</td>
                  <td style={{ color: statusColor(r.status), fontWeight: 600 }}>{r.status}</td>
                  <td className="mono">{r.currentStep}</td>
                  <td className="mono">{r.startedAt ? new Date(r.startedAt).toLocaleString() : "—"}</td>
                  <td className="mono">{r.completedAt ? new Date(r.completedAt).toLocaleString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}