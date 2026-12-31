"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface RuleDraft {
  factField: string;
  operator: string;
  expectedValue: string;
}

export function ConfigItemWizard() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState<RuleDraft[]>([{ factField: "firewallEnabled", operator: "equals", expectedValue: "true" }]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const updateRule = (i: number, patch: Partial<RuleDraft>) => {
    setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };

  async function create() {
    setBusy(true);
    setError(null);
    const payload = {
      name,
      description,
      rules: rules.map((r) => ({
        factField: r.factField,
        operator: r.operator,
        expectedValue: r.factField === "localAdminsCount" ? Number(r.expectedValue) : r.expectedValue === "true",
      })),
    };
    const res = await fetch(`${API}/api/console/configItems`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? "Create failed"); return; }
    router.push(`/assets/compliance/config-items/${body.id}`);
    router.refresh();
  }

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Create Configuration Item Wizard</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: "100%", height: 60 }} /></label>
            <h4>Rules</h4>
            {rules.map((r, i) => (
              <div key={i} style={{ display: "flex", gap: 6, marginBottom: 6 }}>
                <select value={r.factField} onChange={(e) => updateRule(i, { factField: e.target.value })}>
                  <option value="firewallEnabled">firewallEnabled</option>
                  <option value="bitlockerEnabled">bitlockerEnabled</option>
                  <option value="localAdminsCount">localAdminsCount</option>
                </select>
                <select value={r.operator} onChange={(e) => updateRule(i, { operator: e.target.value })}>
                  <option value="equals">equals</option>
                  <option value="lessThan">lessThan</option>
                  <option value="greaterThan">greaterThan</option>
                </select>
                <input value={r.expectedValue} onChange={(e) => updateRule(i, { expectedValue: e.target.value })} placeholder="value" />
              </div>
            ))}
            <button className="btn" onClick={() => setRules([...rules, { factField: "firewallEnabled", operator: "equals", expectedValue: "true" }])}>Add Rule</button>
          </div>
          {error && <p style={{ color: "#c62828", marginTop: 10 }}>{error}</p>}
        </div>
      </section>
      <section className="details">
        <h3>Wizard</h3>
        <button className="btn btn-primary" disabled={busy || !name.trim()} onClick={create}>{busy ? "Creating…" : "Create"}</button>
      </section>
    </>
  );
}