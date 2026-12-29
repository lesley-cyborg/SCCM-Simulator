"use client";

export interface RuleDraft {
  ruleType: "QUERY" | "DIRECT" | "INCLUDE" | "EXCLUDE";
  join: "AND" | "OR";
  conditions: { field: string; operator: string; value: string }[];
  resourceId: string;
  collectionId: string;
}

export const emptyDraft = (): RuleDraft => ({
  ruleType: "QUERY", join: "AND",
  conditions: [{ field: "os", operator: "contains", value: "" }],
  resourceId: "", collectionId: "",
});

export function draftsToPayload(drafts: RuleDraft[]) {
  return drafts.map((d) => {
    switch (d.ruleType) {
      case "QUERY": return { ruleType: d.ruleType, ruleValue: { join: d.join, conditions: d.conditions } };
      case "DIRECT": return { ruleType: d.ruleType, ruleValue: { resourceId: Number(d.resourceId) } };
      default: return { ruleType: d.ruleType, ruleValue: { collectionId: d.collectionId } };
    }
  });
}

const FIELDS = ["os", "name", "ipAddress", "clientState", "department"];
const OPERATORS = ["equals", "notEquals", "contains", "startsWith", "endsWith", "inSubnet"];

interface Props {
  drafts: RuleDraft[];
  onChange: (d: RuleDraft[]) => void;
  collectionOptions: { id: string; name: string }[];
}

export function RuleBuilder({ drafts, onChange, collectionOptions }: Props) {
  const update = (i: number, patch: Partial<RuleDraft>) =>
    onChange(drafts.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {drafts.map((d, i) => (
        <div key={i} style={{ border: "1px solid var(--pane-border)", borderRadius: 3, padding: 8 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 6 }}>
            <select value={d.ruleType} onChange={(e) => update(i, { ruleType: e.target.value as RuleDraft["ruleType"] })}>
              {["QUERY", "DIRECT", "INCLUDE", "EXCLUDE"].map((t) => <option key={t}>{t}</option>)}
            </select>
            {d.ruleType === "QUERY" && (
              <select value={d.join} onChange={(e) => update(i, { join: e.target.value as "AND" | "OR" })}>
                <option>AND</option><option>OR</option>
              </select>
            )}
            <button className="btn" style={{ marginLeft: "auto" }} onClick={() => onChange(drafts.filter((_, j) => j !== i))}>
              Remove
            </button>
          </div>

          {d.ruleType === "QUERY" && d.conditions.map((c, ci) => (
            <div key={ci} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
              <select value={c.field} onChange={(e) => update(i, { conditions: d.conditions.map((x, xi) => xi === ci ? { ...x, field: e.target.value } : x) })}>
                {FIELDS.map((f) => <option key={f}>{f}</option>)}
              </select>
              <select value={c.operator} onChange={(e) => update(i, { conditions: d.conditions.map((x, xi) => xi === ci ? { ...x, operator: e.target.value } : x) })}>
                {OPERATORS.map((o) => <option key={o}>{o}</option>)}
              </select>
              <input value={c.value} placeholder="value" onChange={(e) => update(i, { conditions: d.conditions.map((x, xi) => xi === ci ? { ...x, value: e.target.value } : x) })} />
            </div>
          ))}
          {d.ruleType === "QUERY" && (
            <button className="btn" onClick={() => update(i, { conditions: [...d.conditions, { field: "os", operator: "contains", value: "" }] })}>
              Add condition
            </button>
          )}
          {d.ruleType === "DIRECT" && (
            <input value={d.resourceId} placeholder="Resource ID" onChange={(e) => update(i, { resourceId: e.target.value })} />
          )}
          {(d.ruleType === "INCLUDE" || d.ruleType === "EXCLUDE") && (
            <select value={d.collectionId} onChange={(e) => update(i, { collectionId: e.target.value })}>
              <option value="">Select collection…</option>
              {collectionOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
        </div>
      ))}
      <button className="btn" onClick={() => onChange([...drafts, emptyDraft()])}>Add rule</button>
    </div>
  );
}