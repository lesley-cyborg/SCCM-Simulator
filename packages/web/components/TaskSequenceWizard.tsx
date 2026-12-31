"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Props {
  bootImages: { id: string; name: string }[];
  osImages: { id: string; name: string }[];
  collectionOptions: { id: string; name: string }[];
}

interface StepDraft {
  stepType: string;
  name: string;
  continueOnError: boolean;
}

const STEP_TYPES = [
  { value: "partition", label: "Partition Disk" },
  { value: "applyOs", label: "Apply Operating System" },
  { value: "applyDrivers", label: "Apply Drivers" },
  { value: "joinDomain", label: "Join Domain" },
  { value: "installClient", label: "Install Configuration Manager Client" },
  { value: "installApplication", label: "Install Application" },
];

export function TaskSequenceWizard({ bootImages, osImages, collectionOptions }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [bootImageId, setBootImageId] = useState(bootImages[0]?.id ?? "");
  const [osImageId, setOsImageId] = useState(osImages[0]?.id ?? "");
  const [steps, setSteps] = useState<StepDraft[]>([
    { stepType: "partition", name: "Partition Disk (UEFI)", continueOnError: false },
    { stepType: "applyOs", name: "Apply OS Image", continueOnError: false },
  ]);
  const [deployNow, setDeployNow] = useState(false);
  const [deployCollectionId, setDeployCollectionId] = useState(collectionOptions.find((c) => c.name === "All Unknown Computers")?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const updateStep = (i: number, patch: Partial<StepDraft>) => {
    setSteps(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  };

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/console/taskSequences`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          bootImageId,
          osImageId,
          steps: steps.map((s, i) => ({ order: i, ...s })),
        }),
      });
      const body = await res.json();
      if (!res.ok) { setError(body.error ?? "Create failed"); setBusy(false); return; }

      if (deployNow && deployCollectionId) {
        const deployRes = await fetch(`${API}/api/console/taskSequences/${body.id}/deploy`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collectionId: deployCollectionId }),
        });
        if (!deployRes.ok) {
          const deployBody = await deployRes.json();
          setError(`Created but deploy failed: ${deployBody.error}`);
          setBusy(false);
          return;
        }
      }

      router.push(`/osd/task-sequences/${body.id}`);
      router.refresh();
    } catch (e) {
      setError("Network error");
    }
    setBusy(false);
  }

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Create Task Sequence Wizard</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 560 }}>
            <label>Name<input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} /></label>
            <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} style={{ width: "100%", height: 60 }} /></label>
            <label>Boot Image
              <select value={bootImageId} onChange={(e) => setBootImageId(e.target.value)} style={{ width: "100%" }}>
                {bootImages.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label>OS Image
              <select value={osImageId} onChange={(e) => setOsImageId(e.target.value)} style={{ width: "100%" }}>
                {osImages.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
            </label>
            <h4>Steps</h4>
            {steps.map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
                <span className="mono" style={{ width: 20 }}>{i}.</span>
                <select value={s.stepType} onChange={(e) => updateStep(i, { stepType: e.target.value })}>
                  {STEP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <input value={s.name} onChange={(e) => updateStep(i, { name: e.target.value })} placeholder="Step name" style={{ flex: 1 }} />
                <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <input type="checkbox" checked={s.continueOnError} onChange={(e) => updateStep(i, { continueOnError: e.target.checked })} />
                  Continue on error
                </label>
                <button className="btn" onClick={() => setSteps(steps.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
            <button className="btn" onClick={() => setSteps([...steps, { stepType: "partition", name: "", continueOnError: false }])}>Add Step</button>
            <hr style={{ margin: "12px 0" }} />
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input type="checkbox" checked={deployNow} onChange={(e) => setDeployNow(e.target.checked)} />
              Deploy immediately to collection
            </label>
            {deployNow && (
              <label>Target Collection
                <select value={deployCollectionId} onChange={(e) => setDeployCollectionId(e.target.value)} style={{ width: "100%" }}>
                  {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
          </div>
          {error && <p style={{ color: "#c62828", marginTop: 10 }}>{error}</p>}
        </div>
      </section>
      <section className="details">
        <h3>Wizard</h3>
        <button className="btn btn-primary" disabled={busy || !name.trim() || steps.length === 0} onClick={create}>
          {busy ? "Creating…" : "Create"}
        </button>
      </section>
    </>
  );
}