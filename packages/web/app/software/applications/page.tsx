import Link from "next/link";
import { apiGet } from "@/lib/api";

interface ApplicationRow { id: string; name: string; description: string | null }

export default async function ApplicationsPage() {
  const { data } = await apiGet<{ data: ApplicationRow[] }>("/api/console/applications?pageSize=100");

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Applications · {data.length} items</span>
          <Link className="btn btn-primary" href="/software/applications/new">Create Application</Link>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead><tr><th>Name</th><th>Description</th></tr></thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.id}>
                  <td><Link href={`/software/applications/${a.id}`}>{a.name}</Link></td>
                  <td>{a.description ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About applications</h3>
        <p>Applications contain one or more deployment types. Each deployment type has an install command, detection rule, and content.</p>
      </section>
    </>
  );
}