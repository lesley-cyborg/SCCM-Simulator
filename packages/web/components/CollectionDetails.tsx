"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RuleBuilder, draftsToPayload, type RuleDraft } from "./RuleBuilder";
import { describeRule } from "@/lib/rules";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface Rule { id: string; ruleType: string; ruleValue: unknown }
interface Member { id: string; device: { name: string; os: string } | null; user: { username: string } | null }

interface Props {
  collection: { id: string; name: string; rules: Rule[]; lastEvaluated: Date | null };
  members: Member[];
  memberTotal: number;
  collectionOptions: { id: string; name: string }[];
}

function toDrafts(rules: Rule[]): RuleDraft[] {
  return rules.map((r) => {
    const v = r.ruleValue as Record<string, unknown>;
    return {
      ruleType: r.ruleType as RuleDraft["ruleType"],
      join: (v.join as "AND" | "OR") ?? "AND",
      conditions: (v.conditions as RuleDraft["conditions"]) ?? [],
      resourceId: v.resourceId !== undefined ? String(v.resourceId) : "",
      collectionId: (v.collectionId as string) ?? "",
    };
  });
}

export function CollectionDetails({ collection, members, memberTotal, collectionOptions }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"members" | "rules">("members");
  const [drafts, setDrafts] = useState<RuleDraft[]>(toDrafts(collection.rules));
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // P2 Step 4: show stale badge if never evaluated or > 5 sim minutes old
  const lastEvalMs = collection.lastEvaluated ? new Date(collection.lastEvaluated).getTime() : 0;
  const isStale = !collection.lastEvaluated || (Date.now() - lastEvalMs > 5 * 60 * 1000);

  async function refreshMembers() {
    setBusy(true);
    const res = await fetch(`${API}/api/console/collections/${collection.id}/evaluate`, { method: "POST" });
    const body = await res.json();
    setBusy(false);
    setNote(res.ok ? `Evaluation: +${body.added} -${body.removed}, ${body.total} members` : body.error);
    router.refresh();
  }

  async function saveRules() {
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/console/collections/${collection.id}/rules`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules: draftsToPayload(drafts) }),
      });
      const body = await res.json();
      setNote(res.ok ? "Rules saved. Update membership to apply." : body.error);
    } catch (err) {
      setNote("Network error: Is the API server running?");
    } finally {
      setBusy(false);
    }
    router.refresh();
  }

  return (
    <section className="details">
      <h3>{collection.name}</h3>
      {isStale && (
        <span className="mono" style={{ color: "#f57c00", fontSize: 11, marginLeft: 8 }}>
          ⚠ Membership may be stale. Click Update Membership.
        </span>
      )}
      {collection.lastEvaluated && (
        <p className="mono" style={{ fontSize: 11, marginTop: 4, color: "var(--text-dim)" }}>
          Last evaluated: {new Date(collection.lastEvaluated).toLocaleTimeString()}
        </p>
      )}
      <div style={{ display: "flex", gap: 6, marginBottom: 8, marginTop: 8 }}>
        <button className={`btn ${tab === "members" ? "btn-primary" : ""}`} onClick={() => setTab("members")}>Members ({memberTotal})</button>
        <button className={`btn ${tab === "rules" ? "btn-primary" : ""}`} onClick={() => setTab("rules")}>Membership Rules</button>
        {tab === "members" && <button className="btn" disabled={busy} onClick={refreshMembers}>{busy ? "Evaluating…" : "Update Membership"}</button>}
        {tab === "rules" && <button className="btn" disabled={busy} onClick={saveRules}>Save Rules</button>}
      </div>
      {note && <p className="mono" style={{ marginBottom: 6 }}>{note}</p>}
      {tab === "members" ? (
        <div className="list-scroll" style={{ maxHeight: 140 }}>
          <table className="list-table">
            <thead><tr><th>Name</th><th>Kind</th><th>Detail</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.device?.name ?? m.user?.username ?? "—"}</td>
                  <td>{m.device ? "Device" : "User"}</td>
                  <td className="mono">{m.device?.os ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="list-scroll" style={{ maxHeight: 140 }}>
          <RuleBuilder drafts={drafts} onChange={setDrafts} collectionOptions={collectionOptions} />
          <ul style={{ marginTop: 8 }}>
            {collection.rules.map((r) => <li key={r.id} className="mono">{describeRule(r)}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}