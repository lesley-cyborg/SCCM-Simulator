import { apiGet } from "@/lib/api";
import { TaskSequenceWizard } from "@/components/TaskSequenceWizard";

export default async function NewTaskSequencePage() {
  const { data: bootImages } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/bootImages");
  const { data: osImages } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/osImages");
  const { data: collections } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/collections?pageSize=100");
  return <TaskSequenceWizard bootImages={bootImages} osImages={osImages} collectionOptions={collections} />;
}