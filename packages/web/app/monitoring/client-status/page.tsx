import { apiGet } from "@/lib/api";

interface ClientStatusSummary {
  active: number;
  inactive: number;
  noClient: number;
  total: number;
}

export default async function ClientStatusPage() {
  const summary = await apiGet<ClientStatusSummary>("/api/console/client-status");

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Client Status</span>
          <span>{summary.total} devices</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Count</th>
                <th>Percentage</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><span style={{ color: "#2e7d32", fontWeight: 600 }}>● Active</span></td>
                <td>{summary.active}</td>
                <td>{((summary.active / summary.total) * 100).toFixed(1)}%</td>
              </tr>
              <tr>
                <td><span style={{ color: "#f57c00", fontWeight: 600 }}>● Inactive</span></td>
                <td>{summary.inactive}</td>
                <td>{((summary.inactive / summary.total) * 100).toFixed(1)}%</td>
              </tr>
              <tr>
                <td><span style={{ color: "#757575", fontWeight: 600 }}>● No Client</span></td>
                <td>{summary.noClient}</td>
                <td>{((summary.noClient / summary.total) * 100).toFixed(1)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About client status</h3>
        <p>
          A client is <strong>Active</strong> if it has sent a heartbeat within the last 7 simulated days.
          <strong>Inactive</strong> clients have not checked in for over 7 days.
          <strong>No Client</strong> means the device has been discovered but the client has not been installed yet.
        </p>
      </section>
    </>
  );
}