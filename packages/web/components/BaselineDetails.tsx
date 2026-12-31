"use client";
import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Baseline { id: string; name: string }
interface ComplianceRecord { id: string; isCompliant: boolean; remediationAttempted: boolean; device: { name: string }; configItem: { name: string } }

interface Props {
  baseline: Baseline;
  collectionOptions: { id: string; name: string }[];
}

export function BaselineDetails({ baseline, collectionOptions }: Props) {
  const [tab, setTab] = useState<"compliance" | "deploy">("compliance");
  const [summary, setSummary] = useState<{ total: number; compliant: number; nonCompliant: number } | null>(null);
  const [records, setRecords] = useState<ComplianceRecord[]>([]);
  const [collectionId, setCollectionId] = useState(collectionOptions.find((c) => c.name === "All Systems")?.id ?? "");
  const [remediationEnabled, setRemediationEnabled] = useState(true);
  const [deployMsg, setDeployMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/console/baselines/${baseline.id}/compliance`)
      .then((res) => res.json())
      .then((data) => {
        setSummary(data.summary);
        setRecords(data.compliance);
      });
  }, [baseline.id, tab]);

  async function deploy() {
    setBusy(true);
    const res = await fetch(`${API}/api/console/baselines/${baseline.id}/deploy`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionId, remediationEnabled }),
    });
    setBusy(false);
    if (res.ok) {
      setDeployMsg("Baseline deployed. Agent will evaluate on next scan cycle.");
      setTab("compliance");
    } else {
      setDeployMsg("Deploy failed.");
    }
  }

  return (
    <section className="details">
      <h3>{baseline.name}</h3>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button className={`btn ${tab === "compliance" ? "btn-primary" : ""}`} onClick={() => setTab("compliance")}>Compliance</button>
        <button className={`btn ${tab === "deploy" ? "btn-primary" : ""}`} onClick={() => setTab("deploy")}>Deploy</button>
      </div>
      {deployMsg && <p className="mono" style={{ marginBottom: 6 }}>{deployMsg}</p>}
      {tab === "compliance" && summary && (
        <div>
          <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
            <div><strong>Total:</strong> {summary.total}</div>
            <div style={{ color: "#2e7d32" }}><strong>Compliant:</strong> {summary.compliant}</div>
            <div style={{ color: "#c62828" }}><strong>Non-Compliant:</strong> {summary.nonCompliant}</div>
          </div>
          <div className="list-scroll" style={{ maxHeight: 200 }}>
            <table className="list-table">
              <thead><tr><th>Device</th><th>Config Item</th><th>Status</th><th>Remediation</th></tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td>{r.device.name}</td>
                    <td>{r.configItem.name}</td>
                    <td style={{ color: r.isCompliant ? "#2e7d32" : "#c62828", fontWeight: 600 }}>
                      {r.isCompliant ? "Compliant" : "Non-Compliant"}
                    </td>
                    <td>{r.remediationAttempted ? "Attempted" : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {tab === "deploy" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
          <label>Collection
            <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} style={{ width: "100%" }}>
              {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input type="checkbox" checked={remediationEnabled} onChange={(e) => setRemediationEnabled(e.target.checked)} />
            Enable remediation
          </label>
          <button className="btn btn-primary" disabled={busy} onClick={deploy}>{busy ? "Deploying…" : "Deploy"}</button>
        </div>
      )}
    </section>
  );
}