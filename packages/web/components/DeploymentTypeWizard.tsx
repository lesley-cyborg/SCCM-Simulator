"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Props {
  applicationId: string;
  contentOptions: { id: string; name: string }[];
}

export function DeploymentTypeWizard({ applicationId, contentOptions }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [installCommand, setInstallCommand] = useState("");
  const [detectionPath, setDetectionPath] = useState("");
  const [contentId, setContentId] = useState(contentOptions[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    const res = await fetch(`${API}/api/console/deploymentTypes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId,
        name,
        installCommand,
        detectionRule: { type: "file", path: detectionPath },
        contentId,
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
        <div className="pane-header"><span>Create Deployment Type Wizard</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Install Command<input value={installCommand} onChange={(e) => setInstallCommand(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Detection Rule (File Path)<input value={detectionPath} onChange={(e) => setDetectionPath(e.target.value)} placeholder="C:\Program Files\App\app.exe" style={{ width: "100%" }} /></label>
            <label>Content
              <select value={contentId} onChange={(e) => setContentId(e.target.value)} style={{ width: "100%" }}>
                {contentOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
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