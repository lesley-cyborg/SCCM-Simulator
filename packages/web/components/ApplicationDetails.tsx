"use client";
import { useState } from "react";
import Link from "next/link";

interface Application { id: string; name: string; description: string | null; deploymentTypes: any[]; deployments: any[] }

interface Props {
  application: Application;
  collectionOptions: { id: string; name: string }[];
}

export function ApplicationDetails({ application }: Props) {
  const [tab, setTab] = useState<"types" | "deployments">("types");

  return (
    <section className="details">
      <h3>{application.name}</h3>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button className={`btn ${tab === "types" ? "btn-primary" : ""}`} onClick={() => setTab("types")}>Deployment Types</button>
        <button className={`btn ${tab === "deployments" ? "btn-primary" : ""}`} onClick={() => setTab("deployments")}>Deployments</button>
      </div>
      
      {tab === "types" && (
        <div>
          <Link className="btn" href={`/software/applications/${application.id}/deployment-types/new`}>Add Deployment Type</Link>
          <div className="list-scroll" style={{ maxHeight: 200, marginTop: 8 }}>
            <table className="list-table">
              <thead><tr><th>Name</th><th>Install Command</th><th>Content</th></tr></thead>
              <tbody>
                {application.deploymentTypes.map((dt: any) => (
                  <tr key={dt.id}>
                    <td>{dt.name}</td>
                    <td className="mono">{dt.installCommand}</td>
                    <td>{dt.content?.name ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "deployments" && (
        <div>
          <Link className="btn" href={`/software/applications/${application.id}/deployments/new`}>Create Deployment</Link>
          <div className="list-scroll" style={{ maxHeight: 200, marginTop: 8 }}>
            <table className="list-table">
              <thead><tr><th>Name</th><th>Collection</th><th>Purpose</th><th>Deadline</th></tr></thead>
              <tbody>
                {application.deployments.map((d: any) => (
                  <tr key={d.id}>
                    <td><Link href={`/monitoring/deployments/${d.id}`}>{d.name}</Link></td>
                    <td>{d.collection?.name ?? "—"}</td>
                    <td>{d.purpose}</td>
                    <td>{d.deadline ? new Date(d.deadline).toLocaleString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}