import { apiGet } from "@/lib/api";
import { BaselineDetails } from "@/components/BaselineDetails";

interface Baseline {
  id: string;
  name: string;
  description: string | null;
  evaluationIntervalMins: number;
  configItems: any[];
}

export default async function BaselineDetailsPage({ params }: { params: { id: string } }) {
  const { data: baselines } = await apiGet<{ data: Baseline[] }>("/api/console/baselines?pageSize=100");
  const baseline = baselines.find((b) => b.id === params.id);
  if (!baseline) return <div>Baseline not found</div>;

  const { data: collections } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/collections?pageSize=100");

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Baseline Details</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <p><strong>Name:</strong> {baseline.name}</p>
          <p><strong>Description:</strong> {baseline.description ?? "—"}</p>
          <p><strong>Evaluation Interval:</strong> {baseline.evaluationIntervalMins} mins</p>
          <h4 style={{ marginTop: 12 }}>Config Items</h4>
          <ul>
            {baseline.configItems.map((ci: any) => (
              <li key={ci.configItem.id}>
                <a href={`/assets/compliance/config-items/${ci.configItem.id}`}>{ci.configItem.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <BaselineDetails baseline={baseline} collectionOptions={collections} />
    </>
  );
}