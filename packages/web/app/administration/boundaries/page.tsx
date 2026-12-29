import { apiGet } from "@/lib/api";

interface BoundaryRow {
  id: number;
  name: string;
  type: string;
  valueStart: string;
  valueEnd: string;
  groups: { boundaryGroup: { id: number; name: string } }[];
}

export default async function BoundariesPage() {
  const { data, total } = await apiGet<{ data: BoundaryRow[]; total: number }>(
    "/api/console/boundaries?pageSize=100"
  );

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Boundaries</span>
          <span>{total} items</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Range</th>
                <th>Boundary groups</th>
              </tr>
            </thead>
            <tbody>
              {data.map((b) => (
                <tr key={b.id}>
                  <td>{b.name}</td>
                  <td>{b.type}</td>
                  <td className="mono">{b.valueStart} – {b.valueEnd}</td>
                  <td>{b.groups.map((g) => g.boundaryGroup.name).join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About boundaries</h3>
        <p>
          A boundary defines a network location (here, an IP range). A device inside a boundary
          inherits its boundary group&apos;s assigned site systems, which is how clients find a
          management point and locate content.
        </p>
      </section>
    </>
  );
}