import { apiGet } from "@/lib/api";
import { TaskSequenceDetails } from "@/components/TaskSequenceDetails";

interface TaskSequence {
  id: string;
  name: string;
  description: string | null;
  bootImage: { name: string };
  osImage: { name: string };
  steps: any[];
  deployments: any[];
}

export default async function TaskSequenceDetailsPage({ params }: { params: { id: string } }) {
  const ts = await apiGet<TaskSequence>(`/api/console/taskSequences/${params.id}`);
  const { data: collections } = await apiGet<{ data: { id: string; name: string }[] }>("/api/console/collections?pageSize=100");
  return <TaskSequenceDetails taskSequence={ts} collectionOptions={collections} />;
}