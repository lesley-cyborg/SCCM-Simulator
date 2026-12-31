import Link from "next/link";
import { apiGet } from "@/lib/api";

interface UpdateRow {
  id: string;
  kbArticleId: string;
  title: string;
  classification: string;
  severity: string;
  releaseDate: string;
}

export default async function UpdatesPage() {
  const { data } = await apiGet<{ data: UpdateRow[] }>("/api/console/updates?pageSize=100");

  const severityColor = (s: string) => {
    if (s === "Critical") return "#c62828";
    if (s === "Important") return "#f57c00";
    if (s === "Moderate") return "#1976d2";
    return "#757575";
  };

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Software Updates · {data.length} items</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>KB Article</th>
                <th>Title</th>
                <th>Classification</th>
                <th>Severity</th>
                <th>Release Date</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td><Link href={`/software/updates/${u.id}`}>{u.kbArticleId}</Link></td>
                  <td>{u.title}</td>
                  <td>{u.classification}</td>
                  <td style={{ color: severityColor(u.severity), fontWeight: 600 }}>{u.severity}</td>
                  <td>{new Date(u.releaseDate).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About software updates</h3>
        <p>View synced updates from the Software Update Point (SUP). Click a KB article to see patch compliance.</p>
      </section>
    </>
  );
}