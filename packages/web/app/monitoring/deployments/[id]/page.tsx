import { apiGet } from "@/lib/api";

interface Assignment { id: string; status: string; device: { name: string; os: string; clientState: string } }
interface Summary { total: number; success: number; unknown: number; error: number; notApplicable: number }

export default async function DeploymentCompliancePage({ params }: { params: { id: string } }) {
  const { deployment, summary, assignments } = await apiGet<{ deployment: any; summary: Summary; assignments: Assignment[] }>(
    `/api/console/deployments/${params.id}/compliance`
  );

  const statusColor = (s: string) => {
    if (s === "SUCCESS") return "#2e7d32";
    if (s === "ERROR") return "#c62828";
    if (s === "NOT_APPLICABLE") return "#757575";
    return "#f57c00";
  };

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>{deployment.name} — Compliance</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <div style={{ display: "flex", gap: 16, marginBottom: 16 }}>
            <div><strong>Total:</strong> {summary.total}</div>
            <div style={{ color: "#2e7d32" }}><strong>Success:</strong> {summary.success}</div>
            <div style={{ color: "#f57c00" }}><strong>Unknown:</strong> {summary.unknown}</div>
            <div style={{ color: "#c62828" }}><strong>Error:</strong> {summary.error}</div>
            <div style={{ color: "#757575" }}><strong>Not Applicable:</strong> {summary.notApplicable}</div>
          </div>
          <table className="list-table">
            <thead><tr><th>Device</th><th>OS</th><th>Client State</th><th>Status</th></tr></thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td>{a.device.name}</td>
                  <td>{a.device.os}</td>
                  <td>{a.device.clientState}</td>
                  <td style={{ color: statusColor(a.status), fontWeight: 600 }}>{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>Deployment Details</h3>
        <p><strong>Purpose:</strong> {deployment.purpose}</p>
        <p><strong>Deadline:</strong> {deployment.deadline ? new Date(deployment.deadline).toLocaleString() : "—"}</p>
      </section>
    </>
  );
}