import Link from "next/link";
import { apiGet } from "@/lib/api";
import { CollectionDetails } from "@/components/CollectionDetails";

interface CollectionRow { id: string; name: string; type: string; lastEvaluated: Date | null }
interface Rule { id: string; ruleType: string; ruleValue: unknown }
interface Member { id: string; device: { name: string; os: string } | null; user: { username: string } | null }

export default async function CollectionsPage({ searchParams }: { searchParams: { id?: string } }) {
  const { data: collections } = await apiGet<{ data: CollectionRow[] }>("/api/console/collections?pageSize=100");
  const selected = collections.find((c) => c.id === searchParams.id) ?? collections.find((c) => c.name === "All Systems") ?? collections[0];

  let rules: Rule[] = [];
  let members: Member[] = [];
  let memberTotal = 0;
  if (selected) {
    const detail = await apiGet<{ rules: Rule[]; lastEvaluated: Date | null }>(`/api/console/collections/${selected.id}`);
    rules = detail.rules;
    const mem = await apiGet<{ data: Member[]; total: number }>(`/api/console/collections/${selected.id}/members?pageSize=100`);
    members = mem.data;
    memberTotal = mem.total;
  }

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Device Collections · {collections.length} items</span>
          <Link className="btn btn-primary" href="/assets/collections/new">Create Collection</Link>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead><tr><th>Name</th><th>Type</th><th>Collection ID</th></tr></thead>
            <tbody>
              {collections.map((c) => (
                <tr key={c.id} className={selected && c.id === selected.id ? "selected" : ""}>
                  <td><Link href={`/assets/collections?id=${c.id}`}>{c.name}</Link></td>
                  <td>{c.type === "DEVICE" ? "Device" : "User"}</td>
                  <td className="mono">{c.id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {selected && (
        <CollectionDetails
          collection={{ id: selected.id, name: selected.name, rules, lastEvaluated: selected.lastEvaluated }}
          members={members}
          memberTotal={memberTotal}
          collectionOptions={collections.map((c) => ({ id: c.id, name: c.name }))}
        />
      )}
    </>
  );
}