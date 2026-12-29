"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Props {
  applicationId: string;
  collectionOptions: { id: string; name: string }[];
}

export function DeploymentWizard({ applicationId, collectionOptions }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [collectionId, setCollectionId] = useState(collectionOptions.find((c) => c.name === "All Systems")?.id ?? "");
  const [purpose, setPurpose] = useState<"AVAILABLE" | "REQUIRED">("REQUIRED");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    const res = await fetch(`${API}/api/console/deployments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        applicationId,
        collectionId,
        purpose,
        deadline: deadline || undefined,
      }),
    });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? "Create failed"); return; }
    router.push(`/software/applications/${applicationId}`);
    router.refresh();
  }

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Create Deployment Wizard</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Collection
              <select value={collectionId} onChange={(e) => setCollectionId(e.target.value)} style={{ width: "100%" }}>
                {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Purpose
              <select value={purpose} onChange={(e) => setPurpose(e.target.value as "AVAILABLE" | "REQUIRED")} style={{ width: "100%" }}>
                <option value="REQUIRED">Required</option>
                <option value="AVAILABLE">Available</option>
              </select>
            </label>
            <label>Deadline (optional)<input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} style={{ width: "100%" }} /></label>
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
