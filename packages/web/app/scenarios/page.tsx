"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Scenario { id: string; name: string; description: string; difficulty: string; category: string }
interface ActiveRun { id: string; scenario: Scenario; ticket: { subject: string; priority: string } | null; score: number; hintsUsed: number }

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [activeRuns, setActiveRuns] = useState<ActiveRun[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API}/api/console/scenarios`).then((r) => r.json()).then((d) => setScenarios(d.data));
    fetch(`${API}/api/console/scenarios/runs/active`).then((r) => r.json()).then((d) => setActiveRuns(d.runs));
  }, []);

  async function start(scenarioId: string) {
    setBusy(scenarioId);
    const res = await fetch(`${API}/api/console/scenarios/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenarioId }),
    });
    setBusy(null);
    if (res.ok) window.location.reload();
  }

  const difficultyColor = (d: string) => {
    if (d === "easy") return "#2e7d32";
    if (d === "medium") return "#f57c00";
    return "#c62828";
  };

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Troubleshooting Scenarios</span></div>
        
        {/* Always show the guided tour link at the top */}
        <div style={{ padding: 12, background: "#e3f2fd", borderBottom: "1px solid var(--pane-border)" }}>
          <strong>New to scenarios?</strong>{" "}
          <Link href="/scenarios/tour" style={{ textDecoration: "underline" }}>Take the guided tour</Link>
        </div>

        {/* Show active run banner only if a run is in progress */}
        {activeRuns.length > 0 && (
          <div style={{ padding: 12, background: "#fff8e1", borderBottom: "1px solid var(--pane-border)" }}>
            <strong>Active Run:</strong>{" "}
            <Link href={`/scenarios/runs/${activeRuns[0].id}`} style={{ textDecoration: "underline" }}>
              {activeRuns[0].ticket?.subject ?? activeRuns[0].scenario.name}
            </Link>
            <span className="mono" style={{ marginLeft: 12 }}>Score: {activeRuns[0].score}</span>
          </div>
        )}
        
        <div className="list-scroll">
          <table className="list-table">
            <thead><tr><th>Name</th><th>Category</th><th>Difficulty</th><th></th></tr></thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.name}</strong>
                    <p style={{ fontSize: 12, color: "var(--text-dim)", margin: "2px 0 0 0" }}>{s.description}</p>
                  </td>
                  <td className="mono">{s.category}</td>
                  <td style={{ color: difficultyColor(s.difficulty), fontWeight: 600 }}>{s.difficulty}</td>
                  <td>
                    <button className="btn btn-primary" disabled={busy !== null || activeRuns.length > 0} onClick={() => start(s.id)}>
                      {busy === s.id ? "Starting…" : "Start"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About scenarios</h3>
        <p>Each scenario introduces a hidden fault into the lab. You receive a ticket describing the symptom, then diagnose and fix it using only the console and logs. Hints cost score.</p>
      </section>
    </>
  );
}