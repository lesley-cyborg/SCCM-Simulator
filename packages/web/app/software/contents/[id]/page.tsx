"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Content { id: string; name: string; version: string; sizeBytes: number }

export default function ContentDetailsPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [content, setContent] = useState<Content | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useState(() => {
    fetch(`${API}/api/console/contents/${params.id}`).then((r) => r.json()).then(setContent);
  });

  async function distribute() {
    setBusy(true);
    const res = await fetch(`${API}/api/console/contents/distribute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contentId: params.id }),
    });
    setBusy(false);
    if (res.ok) {
      setMsg("Content distribution initiated. Check distmgr.log for progress.");
      router.refresh();
    } else {
      const body = await res.json();
      setMsg(body.error ?? "Distribution failed");
    }
  }

  if (!content) return <div className="p-4">Loading...</div>;

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Content: {content.name}</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <p><strong>Version:</strong> {content.version}</p>
          <p><strong>Size:</strong> {(content.sizeBytes / 1024 / 1024).toFixed(1)} MB</p>
          <button className="btn btn-primary" disabled={busy} onClick={distribute}>
            {busy ? "Distributing…" : "Distribute Content"}
          </button>
          {msg && <p className="mono" style={{ marginTop: 8 }}>{msg}</p>}
        </div>
      </section>
      <section className="details">
        <h3>About content distribution</h3>
        <p>Content must be distributed to at least one DP before clients can download it. Distribution takes time based on content size.</p>
      </section>
    </>
  );
}