import Link from "next/link";
import { apiGet } from "@/lib/api";

interface TaskSequenceRow {
  id: string;
  name: string;
  description: string | null;
  bootImage: { name: string };
  osImage: { name: string };
  steps: any[];
}

export default async function TaskSequencesPage() {
  const { data } = await apiGet<{ data: TaskSequenceRow[] }>("/api/console/taskSequences?pageSize=100");

  return (
    <>
      <section className="list">
        <div className="pane-header">
          <span>Task Sequences · {data.length} items</span>
          <Link className="btn btn-primary" href="/osd/task-sequences/new">Create Task Sequence</Link>
        </div>
        <div className="list-scroll">
          <table className="list-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Boot Image</th>
                <th>OS Image</th>
                <th>Steps</th>
              </tr>
            </thead>
            <tbody>
              {data.map((ts) => (
                <tr key={ts.id}>
                  <td><Link href={`/osd/task-sequences/${ts.id}`}>{ts.name}</Link></td>
                  <td>{ts.bootImage.name}</td>
                  <td>{ts.osImage.name}</td>
                  <td>{ts.steps.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="details">
        <h3>About task sequences</h3>
        <p>Task sequences automate OS deployment. They run on unknown computers that PXE boot and execute a series of steps (partition, apply OS, join domain, install client).</p>
      </section>
    </>
  );
}