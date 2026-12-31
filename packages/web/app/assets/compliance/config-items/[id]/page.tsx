import { apiGet } from "@/lib/api";

interface ConfigItem { id: string; name: string; description: string | null; rules: any[]; baselines: any[] }

export default async function ConfigItemDetailsPage({ params }: { params: { id: string } }) {
  const ci = await apiGet<ConfigItem>(`/api/console/configItems/${params.id}`);

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Configuration Item Details</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <p><strong>Name:</strong> {ci.name}</p>
          <p><strong>Description:</strong> {ci.description ?? "—"}</p>
          <h4 style={{ marginTop: 12 }}>Rules</h4>
          <table className="list-table">
            <thead><tr><th>Fact</th><th>Operator</th><th>Expected</th></tr></thead>
            <tbody>
              {ci.rules.map((r: any) => (
                <tr key={r.id}>
                  <td className="mono">{r.factField}</td>
                  <td>{r.operator}</td>
                  <td className="mono">{JSON.stringify(r.expectedValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4 style={{ marginTop: 12 }}>Used in Baselines</h4>
          <ul>
            {ci.baselines.length === 0 && <li className="mono">—</li>}
            {ci.baselines.map((b: any) => (
              <li key={b.baseline.id}><a href={`/assets/compliance/baselines/${b.baseline.id}`}>{b.baseline.name}</a></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="details">
        <h3>About this config item</h3>
        <p>This config item has {ci.rules.length} rule(s) and is included in {ci.baselines.length} baseline(s).</p>
      </section>
    </>
  );
}