import { apiGet } from "@/lib/api";
import { ApplicationDetails } from "@/components/ApplicationDetails.jsx";

interface Application { id: string; name: string; description: string | null; deploymentTypes: any[]; deployments: any[] }

export default async function ApplicationDetailsPage({ params }: { params: { id: string } }) {
  const app = await apiGet<Application>(`/api/console/applications/${params.id}`);
  const { data: collections } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/collections?pageSize=100");

  return (
    <>
      <section className="list">
        <div className="pane-header"><span>Application Details</span></div>
        <div className="list-scroll" style={{ padding: 14 }}>
          <p><strong>Name:</strong> {app.name}</p>
          <p><strong>Description:</strong> {app.description ?? "—"}</p>
        </div>
      </section>
      <ApplicationDetails application={app} collectionOptions={collections} />
    </>
  );
}