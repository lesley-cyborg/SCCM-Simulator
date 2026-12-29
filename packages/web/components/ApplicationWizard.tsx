"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function ApplicationWizard() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    const res = await fetch(`${API}/api/console/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? "Create failed"); return; }
    router.push(`/software/applications/${body.id}`);
    router.refresh();
  }

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Create Application Wizard</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: "100%", height: 60 }} /></label>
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