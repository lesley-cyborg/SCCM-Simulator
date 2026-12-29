import { apiGet } from "@/lib/api";

interface BoundaryGroupRow {
  id: number;
  name: string;
  description: string | null;
  members: { boundary: { id: number; name: string } }[];
  siteSystems: { siteSystem: { id: number; serverName: string; role: string } }[];
}

export default async function BoundaryGroupsPage() {
  const { data, total } = await apiGet<{ data: BoundaryGroupRow[]; total: number }>(
    "/api/console/boundary-groups?pageSize=100"
  );

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Boundary Groups</span>
          <span>{total} items</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Boundaries</th>
                <th>Assigned site systems</th>
              </tr>
            </thead>
            <tbody>
              {data.map((g) => (
                <tr key={g.id}>
                  <td>{g.name}</td>
                  <td>{g.members.map((m) => m.boundary.name).join(", ") || "—"}</td>
                  <td className="mono">
                    {g.siteSystems.map((s) => `${s.siteSystem.serverName} (${s.siteSystem.role})`).join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About content location</h3>
        <p>
          Assigned site systems are what a client receives when it asks &quot;where is my content?&quot;.
          A device whose boundary group has no management point cannot install a client; one with no
          distribution point cannot download content. Both are P1 faults you can demonstrate later.
        </p>
      </section>
    </>
  );
}