import { apiGet } from "@/lib/api";
import { DeploymentTypeWizard } from "@/components/DeploymentTypeWizard.jsx";

export default async function NewDeploymentTypePage({ params }: { params: { id: string } }) {
  const { data: contents } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/contents?pageSize=100");
  return <DeploymentTypeWizard applicationId={params.id} contentOptions={contents} />;
}
