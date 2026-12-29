import { apiGet } from "@/lib/api";
import { CollectionWizard } from "@/components/CollectionWizard";

export default async function NewCollectionPage() {
  const { data } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/collections?pageSize=100");
  return <CollectionWizard collectionOptions={data} />;
}