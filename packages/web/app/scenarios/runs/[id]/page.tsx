"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Run {
  id: string;
  status: string;
  score: number;
  hintsUsed: number;
  resolved: boolean;
  scenario: { name: string; faultId: string };
  ticket: { subject: string; description: string; priority: string; status: string } | null;
}

export default function ScenarioRunPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [run, setRun] = useState<Run | null>(null);
  const [verifyResult, setVerifyResult] = useState<{ resolved: boolean; currentScore: number } | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/console/scenarios/runs/${params.id}`).then((r) => r.json()).then(setRun);
  }, [params.id, verifyResult, hint]);

  async function peekHint() {
    const res = await fetch(`${API}/api/console/scenarios/runs/${params.id}/next-hint`);
    const data = await res.json();
    setHint(data.hint);
  }

  async function requestHint() {
    setBusy(true);
    const res = await fetch(`${API}/api/console/scenarios/runs/${params.id}/request-hint`, { method: "POST" });
    const data = await res.json();
    setBusy(false);
    if (res.ok) {
      setHint(data.hint);
      router.refresh();
    }
  }

  async function verify() {
    setBusy(true);
    const res = await fetch(`${API}/api/console/scenarios/runs/${params.id}/verify`, { method: "POST" });
    const data = await res.json();
    setBusy(false);
    setVerifyResult(data);
    router.refresh();
  }

  if (!run) return <div className="p-4">Loading...</div>;

  const priorityColor = (p: string) => p === "high" ? "#c62828" : p === "medium" ? "#f57c00" : "#1976d2";

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Ticket: {run.ticket?.subject}</span>
          <span className="mono">Score: {run.score} · Hints used: {run.hintsUsed}</span>
        </div>
        <div className="list-scroll" style={{ padding: 16 }}>
          {run.ticket && (
            <div style={{ border: "1px solid var(--pane-border)", borderRadius: 4, padding: 12, marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <strong>{run.ticket.subject}</strong>
                <span style={{ color: priorityColor(run.ticket.priority), fontWeight: 600, textTransform: "uppercase", fontSize: 11 }}>
                  {run.ticket.priority} priority
                </span>
              </div>
              <p style={{ fontSize: 13 }}>{run.ticket.description}</p>
            </div>
          )}

          {hint && (
            <div style={{ background: "#e3f2fd", border: "1px solid #90caf9", borderRadius: 4, padding: 12, marginBottom: 12 }}>
              <strong>💡 Hint:</strong> {hint}
            </div>
          )}

          {verifyResult && (
            <div style={{
              background: verifyResult.resolved ? "#e8f5e9" : "#ffebee",
              border: `1px solid ${verifyResult.resolved ? "#a5d6a7" : "#ef9a9a"}`,
              borderRadius: 4, padding: 12, marginBottom: 12,
            }}>
              <strong>{verifyResult.resolved ? "✓ Resolved!" : "✗ Not yet resolved"}</strong>
              {!verifyResult.resolved && <span> — the underlying cause is still present. Keep investigating.</span>}
            </div>
          )}

          {run.status === "ACTIVE" && (
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={peekHint} disabled={busy}>Peek at next hint (free)</button>
              <button className="btn" onClick={requestHint} disabled={busy}>Request hint (−10 score)</button>
              <button className="btn btn-primary" onClick={verify} disabled={busy}>
                {busy ? "Checking…" : "Verify fix"}
              </button>
            </div>
          )}

          {run.status === "COMPLETED" && (
            <div style={{ background: "#e8f5e9", padding: 12, borderRadius: 4 }}>
              <strong>Scenario complete.</strong> Final score: {run.score}/100. Hints used: {run.hintsUsed}.
            </div>
          )}
        </div>
      </section>
      <section className="details">
        <h3>How to diagnose</h3>
        <p>Use the console and the <strong>Monitoring → Logs</strong> viewer. Filter by the device or log file mentioned in the ticket. Real Configuration Manager log files are named exactly as they are in the product.</p>
      </section>
    </>
  );
}