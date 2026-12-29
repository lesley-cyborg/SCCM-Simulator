"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RuleBuilder, draftsToPayload, emptyDraft, type RuleDraft } from "./RuleBuilder";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function CollectionWizard({ collectionOptions }: { collectionOptions: { id: string; name: string }[] }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [limiting, setLimiting] = useState(collectionOptions.find((c) => c.name === "All Systems")?.id ?? "");
  const [drafts, setDrafts] = useState<RuleDraft[]>([emptyDraft()]);
  const [fullEval, setFullEval] = useState(1440);
  const [incremental, setIncremental] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    const res = await fetch(`${API}/api/console/collections`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, type: "DEVICE", limitingCollectionId: limiting || null,
        rules: draftsToPayload(drafts),
        fullEvalIntervalMins: fullEval, incrementalEvalIntervalMins: incremental,
      }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? "Create failed"); return; }
    router.push(`/assets/collections?id=${body.id}`);
    router.refresh();
  }

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Create Device Collection Wizard</span><span>Step {step} of 3</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          {step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
              <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
              <label>Limiting collection
                <select value={limiting} onChange={(e) => setLimiting(e.target.value)} style={{ width: "100%" }}>
                  {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            </div>
          )}
          {step === 2 && <RuleBuilder drafts={drafts} onChange={setDrafts} collectionOptions={collectionOptions} />}
          {step === 3 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
              <label>Full evaluation (mins)<input type="number" value={fullEval} onChange={(e) => setFullEval(Number(e.target.value))} /></label>
              <label>Incremental evaluation (mins)<input type="number" value={incremental} onChange={(e) => setIncremental(Number(e.target.value))} /></label>
              <p className="mono">{name || "(unnamed)"} · {drafts.length} rule(s) · limited by {collectionOptions.find((c) => c.id === limiting)?.name}</p>
            </div>
          )}
          {error && <p style={{ color: "#c62828", marginTop: 10 }}>{error}</p>}
        </div>
      </section>
      <section className="details">
        <h3>Wizard</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" disabled={step === 1} onClick={() => setStep(step - 1)}>Back</button>
          {step < 3
            ? <button className="btn btn-primary" disabled={step === 1 && !name.trim()} onClick={() => setStep(step + 1)}>Next</button>
            : <button className="btn btn-primary" disabled={busy || !name.trim()} onClick={create}>{busy ? "Creating…" : "Create"}</button>}
        </div>
      </section>
    </>
  );
}