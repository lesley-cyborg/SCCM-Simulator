import Link from "next/link";
import type { Collection } from "@sccm/shared";

const API = process.env.API_URL ?? "http://localhost:4000";

interface MemberRow {
  id: number;
  device: { id: number; name: string; os: string } | null;
  user: { id: number; username: string; fullName: string } | null;
}

export default async function CollectionsPage({ searchParams }: { searchParams: { id?: string } }) {
  const colRes = await fetch(`${API}/api/console/collections?pageSize=100`, { cache: "no-store" });
  if (!colRes.ok) throw new Error("Failed to fetch collections");
  const { data: collections } = (await colRes.json()) as { data: Collection[]; total: number };

  const selected =
    collections.find((c) => c.id === searchParams.id) ??
    collections.find((c) => c.name === "All Systems") ??
    collections[0];

  let members: MemberRow[] = [];
  let memberTotal = 0;
  if (selected) {
    const memRes = await fetch(`${API}/api/console/collections/${selected.id}/members?pageSize=100`, { cache: "no-store" });
    if (memRes.ok) {
      const body = (await memRes.json()) as { data: MemberRow[]; total: number };
      members = body.data;
      memberTotal = body.total;
    }
  }

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Device Collections</span>
          <Link className="btn btn-primary" href="/assets/collections/new">Create Collection</Link>
          <span>{collections.length} items</span>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Collection ID</th>
              </tr>
            </thead>
            <tbody>
              {collections.map((collection) => (
                <tr key={collection.id} className={selected && collection.id === selected.id ? "selected" : ""}>
                  <td>
                    <Link href={`/assets/collections?id=${collection.id}`}>{collection.name}</Link>
                  </td>
                  <td>{collection.type === "DEVICE" ? "Device" : "User"}</td>
                  <td className="mono">{collection.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="details">
        <h3>{selected ? `Members — ${selected.name}` : "Members"} ({memberTotal})</h3>
        <div className="list-scroll" style={{ maxHeight: 150 }}>
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Kind</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td>{member.device?.name ?? member.user?.username ?? `Member ${member.id}`}</td>
                  <td>{member.device ? "Device" : "User"}</td>
                  <td className="mono">{member.device?.os ?? member.user?.fullName ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}