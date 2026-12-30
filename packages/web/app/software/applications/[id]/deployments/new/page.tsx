import { apiGet } from "@/lib/api";
import { DeploymentWizard } from "@/components/DeploymentWizard";

export default async function NewDeploymentPage({ params }: { params: { id: string } }) {
  const { data: collections } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/collections?pageSize=100");
  return <DeploymentWizard applicationId={params.id} collectionOptions={collections} />;
}