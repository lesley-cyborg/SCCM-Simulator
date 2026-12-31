import { apiGet } from "@/lib/api";
import { BaselineWizard } from "@/components/BaseLineWizard";

export default async function NewBaselinePage() {
  const { data: configItems } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/configItems?pageSize=100");
  return <BaselineWizard configItemOptions={configItems} />;
}