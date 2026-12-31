"use client";

import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Summary {
  clientHealth: { total: number; active: number; inactive: number; noClient: number };
  deploymentCompliance: { total: number; success: number; inProgress: number; error: number; unknown: number };
  updateCompliance: { total: number; installed: number; required: number; unknown: number; failed: number };
}

export default function ReportingPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tab, setTab] = useState<"health" | "deployments" | "updates">("health");

  useEffect(() => {
    fetch(`${API}/api/console/reports/summary`)
      .then((res) => res.json())
      .then(setSummary);
  }, []);

  const downloadCSV = (type: string) => {
    window.location.href = `${API}/api/console/reports/export?type=${type}`;
  };

  if (!summary) return <div className="p-4">Loading...</div>;

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Compliance & Health Reports</span>
          <button className="btn btn-primary" onClick={() => downloadCSV(tab === "health" ? "client-health" : tab)}>
            Export CSV
          </button>
        </div>
        <div style={{ display: "flex", gap: 6, padding: "8px 12px", borderBottom: "1px solid var(--pane-border)" }}>
          <button className={`btn ${tab === "health" ? "btn-primary" : ""}`} onClick={() => setTab("health")}>Client Health</button>
          <button className={`btn ${tab === "deployments" ? "btn-primary" : ""}`} onClick={() => setTab("deployments")}>Deployment Compliance</button>
          <button className={`btn ${tab === "updates" ? "btn-primary" : ""}`} onClick={() => setTab("updates")}>Update Compliance</button>
        </div>
        <div className="list-scroll" style={{ padding: 16 }}>
          {tab === "health" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              <StatCard label="Total Devices" value={summary.clientHealth.total} color="#000" />
              <StatCard label="Active" value={summary.clientHealth.active} color="#2e7d32" />
              <StatCard label="Inactive" value={summary.clientHealth.inactive} color="#f57c00" />
              <StatCard label="No Client" value={summary.clientHealth.noClient} color="#757575" />
            </div>
          )}
          {tab === "deployments" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16 }}>
              <StatCard label="Total Assignments" value={summary.deploymentCompliance.total} color="#000" />
              <StatCard label="Success" value={summary.deploymentCompliance.success} color="#2e7d32" />
              <StatCard label="In Progress" value={summary.deploymentCompliance.inProgress} color="#1976d2" />
              <StatCard label="Error" value={summary.deploymentCompliance.error} color="#c62828" />
              <StatCard label="Unknown" value={summary.deploymentCompliance.unknown} color="#757575" />
            </div>
          )}
          {tab === "updates" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16 }}>
              <StatCard label="Total States" value={summary.updateCompliance.total} color="#000" />
              <StatCard label="Installed" value={summary.updateCompliance.installed} color="#2e7d32" />
              <StatCard label="Required" value={summary.updateCompliance.required} color="#f57c00" />
              <StatCard label="Failed" value={summary.updateCompliance.failed} color="#c62828" />
              <StatCard label="Unknown" value={summary.updateCompliance.unknown} color="#757575" />
            </div>
          )}
        </div>
      </section>
      <section className="details">
        <h3>About reports</h3>
        <p>Aggregated compliance data across the site. Use the Export CSV button to generate an audit-ready report with timestamps.</p>
        <p className="mono" style={{ fontSize: 11, marginTop: 8 }}>Next: Configuration baselines and remediation rules.</p>
      </section>
    </>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div style={{ border: "1px solid var(--pane-border)", borderRadius: 4, padding: 16, textAlign: "center" }}>
      <div style={{ fontSize: 24, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 4 }}>{label}</div>
    </div>
  );
}