import Link from "next/link";
import { apiGet } from "@/lib/api";

interface BaselineRow { id: string; name: string; description: string | null; configItems: any[] }

export default async function BaselinesPage() {
  const { data } = await apiGet<{ data: BaselineRow[] }>("/api/console/baselines?pageSize=100");

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Baselines · {data.length} items</span>
          <Link className="btn btn-primary" href="/assets/compliance/baselines/new">Create Baseline</Link>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead><tr><th>Name</th><th>Description</th><th>Config Items</th></tr></thead>
            <tbody>
              {data.map((b) => (
                <tr key={b.id}>
                  <td><Link href={`/assets/compliance/baselines/${b.id}`}>{b.name}</Link></td>
                  <td>{b.description ?? "—"}</td>
                  <td>{b.configItems.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About baselines</h3>
        <p>A baseline groups config items and deploys them to collections. The agent evaluates compliance and optionally remediates.</p>
      </section>
    </>
  );
}