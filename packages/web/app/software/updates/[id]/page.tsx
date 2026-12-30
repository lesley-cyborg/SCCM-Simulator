import { apiGet } from "@/lib/api";

interface State { id: string; state: string; device: { name: string; os: string } }
interface Summary { total: number; installed: number; required: number; unknown: number; failed: number }

export default async function UpdateCompliancePage({ params }: { params: { id: string } }) {
  const { update, summary, states } = await apiGet<{
    update: any;
    summary: Summary;
    states: State[];
  }>(`/api/console/updates/${params.id}/compliance`);

  const stateColor = (s: string) => {
    if (s === "Installed") return "#2e7d32";
    if (s === "Failed") return "#c62828";
    if (s === "Required") return "#f57c00";
    return "#757575";
  };

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>{update.kbArticleId} — {update.title}</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
            <div><strong>Total:</strong> {summary.total}</div>
            <div style={{ color: "#2e7d32" }}><strong>Installed:</strong> {summary.installed}</div>
            <div style={{ color: "#f57c00" }}><strong>Required:</strong> {summary.required}</div>
            <div style={{ color: "#757575" }}><strong>Unknown:</strong> {summary.unknown}</div>
            <div style={{ color: "#c62828" }}><strong>Failed:</strong> {summary.failed}</div>
          </div>
          <table className="list-table">
            <thead><tr><th>Device</th><th>OS</th><th>State</th></tr></thead>
            <tbody>
              {states.map((s) => (
                <tr key={s.id}>
                  <td>{s.device.name}</td>
                  <td>{s.device.os}</td>
                  <td style={{ color: stateColor(s.state), fontWeight: 600 }}>{s.state}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>Update Details</h3>
        <p><strong>Classification:</strong> {update.classification}</p>
        <p><strong>Severity:</strong> {update.severity}</p>
        <p><strong>Release Date:</strong> {new Date(update.releaseDate).toLocaleDateString()}</p>
        <p><strong>Size:</strong> {(update.sizeBytes / 1024 / 1024).toFixed(1)} MB</p>
      </section>
    </>
  );
}