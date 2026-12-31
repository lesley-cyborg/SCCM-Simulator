"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Props {
  configItemOptions: { id: string; name: string }[];
}

export function BaselineWizard({ configItemOptions }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [evaluationIntervalMins, setEvaluationIntervalMins] = useState(1440);
  const [selectedCIs, setSelectedCIs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const toggleCI = (id: string) => {
    setSelectedCIs((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  async function create() {
    setBusy(true);
    setError(null);
    const res = await fetch(`${API}/api/console/baselines`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, evaluationIntervalMins, configItemIds: selectedCIs }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? "Create failed"); return; }
    router.push(`/assets/compliance/baselines/${body.id}`);
    router.refresh();
  }

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Create Baseline Wizard</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: "100%", height: 60 }} /></label>
            <label>Evaluation Interval (mins)<input type="number" value={evaluationIntervalMins} onChange={(e) => setEvaluationIntervalMins(Number(e.target.value))} /></label>
            <h4>Config Items</h4>
            {configItemOptions.map((ci) => (
              <label key={ci.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input type="checkbox" checked={selectedCIs.includes(ci.id)} onChange={() => toggleCI(ci.id)} />
                {ci.name}
              </label>
            ))}
          </div>
          {error && <p style={{ color: "#c62828", marginTop: 10 }}>{error}</p>}
        </div>
      </section>
      <section className="details">
        <h3>Wizard</h3>
        <button className="btn btn-primary" disabled={busy || !name.trim() || selectedCIs.length === 0} onClick={create}>{busy ? "Creating…" : "Create"}</button>
      </section>
    </>
  );
}