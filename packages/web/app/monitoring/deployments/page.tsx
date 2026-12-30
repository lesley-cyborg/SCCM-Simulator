import Link from "next/link";
import { apiGet } from "@/lib/api";

interface DeploymentRow { id: string; name: string; purpose: string; application: { name: string } }

export default async function DeploymentsPage() {
  const { data } = await apiGet<{ data: DeploymentRow[] }>("/api/console/deployments?pageSize=100");

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Deployments · {data.length} items</span></div>
        <div className="list-scroll">
          <table className="list-table">
            <thead><tr><th>Name</th><th>Application</th><th>Purpose</th></tr></thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.id}>
                  <td><Link href={`/monitoring/deployments/${d.id}`}>{d.name}</Link></td>
                  <td>{d.application.name}</td>
                  <td>{d.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About deployment monitoring</h3>
        <p>View compliance status for each deployment. Statuses include Success, Unknown, Error, and Not Applicable.</p>
      </section>
    </>
  );
}